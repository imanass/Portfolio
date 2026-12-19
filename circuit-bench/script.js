const tabs = [...document.querySelectorAll('[role="tab"]')];
const panels = [...document.querySelectorAll('[role="tabpanel"]')];

function selectTool(tab) {
    tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel) => {
        panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    });

    const activeTool = tab.id.replace("tab-", "");
    const description = document.querySelector("#asideDescription");
    document.querySelectorAll(".circuit-diagram").forEach((diagram) => {
        diagram.hidden = diagram.dataset.diagram !== activeTool;
    });

    if (activeTool === "divider") {
        description.textContent = "An unloaded voltage divider. A connected load can change the output voltage.";
    } else if (activeTool === "pwm") {
        description.textContent = "An ideal PWM signal. Its average is not a steady analog output.";
    } else {
        description.textContent = "An idealized LED circuit. Check the LED datasheet and resistor power rating before building.";
    }
}

tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTool(tab));
    tab.addEventListener("keydown", (event) => {
        const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!direction) return;
        event.preventDefault();
        const nextTab = tabs[(index + direction + tabs.length) % tabs.length];
        selectTool(nextTab);
        nextTab.focus();
    });
});

function numberFrom(id) {
    return Number(document.getElementById(id).value);
}

function inputIsValid(id) {
    const input = document.getElementById(id);
    return input.value !== "" && input.validity.valid;
}

function formatOhms(value) {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)} MΩ`;
    if (value >= 1000) return `${(value / 1000).toFixed(value >= 10_000 ? 1 : 2).replace(/\.?0+$/, "")} kΩ`;
    return `${value.toFixed(value >= 100 ? 0 : 1).replace(/\.0$/, "")} Ω`;
}

function nextE12(value) {
    const series = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
    const exponent = Math.floor(Math.log10(value));
    const candidates = [];
    for (let decade = exponent - 1; decade <= exponent + 2; decade += 1) {
        series.forEach((step) => candidates.push(step * (10 ** decade)));
    }
    return candidates.sort((a, b) => a - b).find((candidate) => candidate >= value);
}

function updateLed() {
    const supply = numberFrom("ledSupply");
    const forward = numberFrom("ledForward");
    const currentMilliAmps = numberFrom("ledCurrent");
    const message = document.querySelector("#ledMessage");
    const valid = ["ledSupply", "ledForward", "ledCurrent"].every(inputIsValid)
        && Number.isFinite(supply) && Number.isFinite(forward) && Number.isFinite(currentMilliAmps)
        && supply > forward && forward > 0 && currentMilliAmps > 0;

    if (!valid) {
        message.textContent = "Enter positive values, with the supply voltage higher than the LED forward voltage.";
        document.querySelector("#idealResistance").textContent = "—";
        document.querySelector("#standardResistance").textContent = "—";
        document.querySelector("#ledActualCurrent").textContent = "—";
        document.querySelector("#ledGlow").classList.remove("is-lit");
        return;
    }

    message.textContent = "";
    const idealResistance = (supply - forward) / (currentMilliAmps / 1000);
    const standardResistance = nextE12(idealResistance);
    const actualCurrent = ((supply - forward) / standardResistance) * 1000;
    const resistorPowerMilliwatts = ((supply - forward) ** 2 / standardResistance) * 1000;
    document.querySelector("#idealResistance").textContent = formatOhms(idealResistance);
    document.querySelector("#standardResistance").textContent = formatOhms(standardResistance);
    document.querySelector("#ledActualCurrent").textContent = `${actualCurrent.toFixed(1)} mA`;
    document.querySelector("#diagramSupplyLabel").textContent = `${supply} V SOURCE`;
    document.querySelector("#diagramResistorLabel").textContent = formatOhms(standardResistance);
    document.querySelector("#ledGlow").classList.toggle("is-lit", actualCurrent > 0);
    document.querySelector("#asideDescription").textContent = `The nearest higher E12 resistor is ${formatOhms(standardResistance)}. Estimated resistor dissipation: ${resistorPowerMilliwatts.toFixed(1)} mW. Check the component rating before building.`;
}

function updateDivider() {
    const supply = numberFrom("dividerSupply");
    const upperResistance = numberFrom("dividerR1");
    const lowerResistance = numberFrom("dividerR2");
    const message = document.querySelector("#dividerMessage");
    const valid = ["dividerSupply", "dividerR1", "dividerR2"].every(inputIsValid)
        && Number.isFinite(supply) && Number.isFinite(upperResistance) && Number.isFinite(lowerResistance)
        && supply > 0 && upperResistance > 0 && lowerResistance > 0;

    if (!valid) {
        message.textContent = "Enter positive values for the supply and both resistors.";
        document.querySelector("#dividerOutput").textContent = "—";
        document.querySelector("#dividerCurrent").textContent = "—";
        return;
    }

    const outputVoltage = supply * lowerResistance / (upperResistance + lowerResistance);
    const dividerCurrentMilliAmps = supply / (upperResistance + lowerResistance) * 1000;
    message.textContent = "";
    document.querySelector("#dividerOutput").textContent = `${outputVoltage.toFixed(2)} V`;
    document.querySelector("#dividerCurrent").textContent = `${dividerCurrentMilliAmps.toFixed(2)} mA`;
    document.querySelector("#dividerSupplyLabel").textContent = `${supply} V INPUT`;
    document.querySelector("#dividerR1Label").textContent = `R₁ / ${formatOhms(upperResistance)}`;
    document.querySelector("#dividerR2Label").textContent = `R₂ / ${formatOhms(lowerResistance)}`;
}

function updatePwm() {
    const supply = numberFrom("pwmSupply");
    const frequency = numberFrom("pwmFrequency");
    const duty = numberFrom("pwmDuty");
    const message = document.querySelector("#pwmMessage");
    const valid = ["pwmSupply", "pwmFrequency"].every(inputIsValid)
        && Number.isFinite(supply) && Number.isFinite(frequency) && Number.isFinite(duty)
        && supply > 0 && frequency > 0 && duty >= 0 && duty <= 100;

    if (!valid) {
        message.textContent = "Enter a positive supply and frequency.";
        document.querySelector("#pwmAverage").textContent = "—";
        document.querySelector("#pwmTiming").textContent = "—";
        return;
    }

    const periodMilliseconds = 1000 / frequency;
    const onTimeMilliseconds = periodMilliseconds * duty / 100;
    const averageVoltage = supply * duty / 100;
    const pulseWidth = 90 * duty / 100;
    const path = [];

    for (let cycle = 0; cycle < 4; cycle += 1) {
        const start = cycle * 90;
        if (cycle === 0) path.push(`M${start} 75`);
        path.push(`L${start} 75 L${start} ${duty > 0 ? 25 : 75}`);
        if (duty > 0) path.push(`L${start + pulseWidth} 25 L${start + pulseWidth} 75`);
    }
    path.push("L360 75");

    message.textContent = "";
    document.querySelector("#pwmDutyValue").textContent = `${duty}%`;
    document.querySelector("#pwmAverage").textContent = `${averageVoltage.toFixed(2)} V average`;
    document.querySelector("#pwmTiming").textContent = `PERIOD ${periodMilliseconds.toFixed(2)} ms / ON ${onTimeMilliseconds.toFixed(2)} ms`;
    document.querySelector("#pwmWave").setAttribute("d", path.join(" "));
    document.querySelector("#diagramSupplyLabel").textContent = `${supply} V SOURCE`;
}

["ledSupply", "ledForward", "ledCurrent"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateLed);
});
["dividerSupply", "dividerR1", "dividerR2"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateDivider);
});
["pwmSupply", "pwmFrequency"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updatePwm);
});
document.querySelector("#pwmDuty").addEventListener("input", updatePwm);

updateLed();
updateDivider();
updatePwm();
