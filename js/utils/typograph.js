/*
  Типограф: ставит неразрывный пробел после предлогов, союзов и коротких слов
  и перед тире, чтобы они не висели в конце строки.
  Работает по текстовым узлам — подходит и для контента из админки Битрикса.
*/

const SHORT_WORDS = [
  "в", "во", "и", "к", "ко", "с", "со", "у", "о", "об", "обо", "а", "на", "по", "за",
  "из", "от", "до", "не", "ни", "но", "да", "для", "при", "без", "под", "над", "про",
  "что", "как", "или", "я", "мы", "вы", "это", "их", "её", "ее", "ваш", "все", "всё",
];

const NBSP = " ";
const SHORT_WORD_RE = new RegExp(`(^|[\\s${NBSP}(«"—])(${SHORT_WORDS.join("|")}) +(?=\\S)`, "gi");
const DASH_RE = / +—/g;
const SKIP = "script, style, svg, textarea, select, option, input, code, pre";

export function typograph(text) {
  let result = text;
  // повторяем, чтобы обработать подряд идущие короткие слова («и в», «а не»)
  for (let i = 0; i < 3; i += 1) {
    result = result.replace(SHORT_WORD_RE, (_, before, word) => `${before}${word}${NBSP}`);
  }
  return result.replace(DASH_RE, `${NBSP}—`);
}

export function initTypograph(root = document.body) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement && node.parentElement.closest(SKIP)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });

  let node = walker.nextNode();
  while (node) {
    const fixed = typograph(node.nodeValue);
    if (fixed !== node.nodeValue) node.nodeValue = fixed;
    node = walker.nextNode();
  }
}
