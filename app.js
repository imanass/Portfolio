const documentRoot = document.documentElement;
const slider = document.querySelector("#dutySlider");
const toggle = document.querySelector("#ledToggle");
const consolePanel = document.querySelector("#benchConsole");
const waveform = document.querySelector("#scopeWave");

documentRoot.classList.add("js");

function updateCircuit() {
    const duty = Number(slider.value);
    const isOn = toggle.getAttribute("aria-pressed") === "true";
    const effectiveDuty = isOn ? duty : 0;
    const averageVoltage = (3.3 * effectiveDuty) / 100;
    const period = 120;
    const highWidth = (period * effectiveDuty) / 100;
    const commands = [];

    for (let cycle = 0; cycle < 4; cycle += 1) {
        const start = cycle * period;
        const end = start + period;

        if (cycle === 0) {
            commands.push(`M ${start} 76`);
        } else {
            commands.push(`L ${start} 76`);
        }

        if (highWidth > 0) {
            commands.push(`L ${start} 20 L ${start + highWidth} 20 L ${start + highWidth} 76`);
        }

        commands.push(`L ${end} 76`);
    }

    waveform.setAttribute("d", commands.join(" "));
    document.querySelector("#dutyValue").textContent = `${duty}%`;
    document.querySelector("#scopeDuty").textContent = isOn ? `${duty}% DUTY` : "OUTPUT LOW";
    document.querySelector("#voltageValue").textContent = `${averageVoltage.toFixed(2)} V`;
    document.querySelector("#controlState").textContent = isOn ? "OUTPUT ON" : "OUTPUT OFF";
    document.querySelector("#controlState").classList.toggle("is-off", !isOn);
    document.querySelector("#consoleLed").classList.toggle("is-off", !isOn);
    document.querySelector("#dutyValue").classList.toggle("is-off", !isOn);
    consolePanel.classList.toggle("is-off", !isOn);
    toggle.setAttribute("aria-label", isOn ? "Turn simulated LED off" : "Turn simulated LED on");
    slider.style.background = `linear-gradient(to right, var(--green) ${duty}%, #48574b ${duty}%)`;
}

slider.addEventListener("input", updateCircuit);
toggle.addEventListener("click", () => {
    const nextState = toggle.getAttribute("aria-pressed") !== "true";
    toggle.setAttribute("aria-pressed", String(nextState));
    updateCircuit();
});
updateCircuit();

const progressBar = document.querySelector("#scrollProgress");
let scrollUpdatePending = false;

function updateScrollProgress() {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
    progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    scrollUpdatePending = false;
}

window.addEventListener("scroll", () => {
    if (!scrollUpdatePending) {
        window.requestAnimationFrame(updateScrollProgress);
        scrollUpdatePending = true;
    }
}, { passive: true });

updateScrollProgress();

const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        }
    }, { threshold: 0.15 });

    revealElements.forEach((element) => revealObserver.observe(element));
} else {
    revealElements.forEach((element) => element.classList.add("is-visible"));
}
