import glossaryB from "../components/glossary-B.txt?raw";
// import glossaryC from "../components/glossary-C.txt?raw";
import glossaryD from "../components/glossary-D.txt?raw";
// import glossaryE from "../components/glossary-E.txt?raw";
// import glossaryF from "../components/glossary-F.txt?raw";

// Combine all five glossary files
const glossaryText = [
    glossaryB,
    // glossaryC,
    glossaryD,
    // glossaryE,
    // glossaryF
].join("\n");

// Parse glossary entries
const glossary = glossaryText
    .split("\n")
    .map(line => {
        const [term, ...definition] = line.split("|");

        return {
            term: term?.trim(),
            definition: definition.join("|").trim()
        };
    })
    .filter(entry => entry.term && entry.definition);

// Sort longest terms first to prioritize multi-word matches
glossary.sort((a, b) => b.term.length - a.term.length);

// Escape regex special characters
function escapeRegex(term) {
    return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Create matching regex
const glossaryRegex = new RegExp(
    `(?<![\\p{L}\\p{N}_])(${glossary
        .map(entry => escapeRegex(entry.term))
        .join("|")})(?![\\p{L}\\p{N}_])`,
    "giu"
);

// Look up definition
function getDefinition(term) {
    return glossary.find(
        entry => entry.term.toLowerCase() === term.toLowerCase()
    )?.definition;
}

// Process text nodes
function processTextNode(node) {
    const text = node.textContent;

    if (!text || !glossaryRegex.test(text)) {
        glossaryRegex.lastIndex = 0;
        return;
    }

    glossaryRegex.lastIndex = 0;

    const fragment = document.createDocumentFragment();
    let lastIndex = 0;

    for (const match of text.matchAll(glossaryRegex)) {
        const index = match.index;
        const matchedTerm = match[0];

        // Add preceding text
        if (index > lastIndex) {
            fragment.appendChild(
                document.createTextNode(text.slice(lastIndex, index))
            );
        }

        // Look up definition
        const definition = getDefinition(matchedTerm);

        // Create glossary hyperlink
        const link = document.createElement("a");
        link.className = "glossary-term";
        link.textContent = matchedTerm;

        // Generate glossary anchor
        const slug = matchedTerm
            .trim()
            .replace(/\s+/g, "-");

        link.href = `/STEM/09-Appendices/01-glossary/#${encodeURIComponent(slug)}`;

        // Accessibility
        link.setAttribute("tabindex", "0");
        link.setAttribute("aria-label", `${matchedTerm}: ${definition}`);

        // Add definition tooltip
        const tooltip = document.createElement("span");
        tooltip.className = "glossary-tooltip";
        tooltip.textContent = definition;

        link.appendChild(tooltip);

        fragment.appendChild(link);

        lastIndex = index + matchedTerm.length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
        fragment.appendChild(
            document.createTextNode(text.slice(lastIndex))
        );
    }

    node.parentNode.replaceChild(fragment, node);
}

// Traverse webpage and process text nodes
function processElement(element) {
    const walker = document.createTreeWalker(
        element,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode(node) {
                const parent = node.parentElement;

                if (!parent || !node.textContent.trim()) {
                    return NodeFilter.FILTER_REJECT;
                }

                // Only process text within <p> and <li> elements
                if (!parent.closest("p, li")) {
                    return NodeFilter.FILTER_REJECT;
                }

                // Ignore elements that should not be modified
                if (parent.closest(
                    "script, style, textarea, input, code, pre, " +
                    "button, a, .glossary-term, .glossary-tooltip, " +
                    "[contenteditable='true']"
                )) {
                    return NodeFilter.FILTER_REJECT;
                }

                return NodeFilter.FILTER_ACCEPT;
            }
        }
    );

    const nodes = [];

    while (walker.nextNode()) {
        nodes.push(walker.currentNode);
    }

    nodes.forEach(processTextNode);
}

// Initialize glossary
function initializeGlossary() {
    processElement(document.body);
}

// Run after page loads
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeGlossary);
} else {
    initializeGlossary();
}