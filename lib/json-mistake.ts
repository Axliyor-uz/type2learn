/**
 * Explains why a text is not valid JSON. Browsers word this error differently,
 * and some do not say where it is, so this finds the first mistake itself.
 */
export class JsonMistake {
  constructor(
    /** The place in the text. */
    readonly at: number,
    /** The place in the data, for example ["items", 2, "uzbek"]. */
    readonly path: readonly (string | number)[],
    readonly what: string,
  ) {}
}

const TOO_SHORT = "The text stops here, but it is not complete. Copy all of it again.";

/**
 * Reads the first { … } or [ … ] in a text. Returns the place where it ends, or the
 * first mistake in it, or null when even this reader cannot say what is wrong.
 */
export function findJsonEnd(json: string): number | JsonMistake | null {
  const path: (string | number)[] = [];
  let at = 0;

  const stop: (what: string, place?: number) => never = (what, place = at) => {
    throw new JsonMistake(place, [...path], at >= json.length ? TOO_SHORT : what);
  };
  const skipSpaces = () => {
    while (at < json.length && " \t\r\n".includes(json[at])) at++;
  };

  function readValue() {
    skipSpaces();
    const char = json[at] ?? stop(TOO_SHORT);
    if (char === "{") return readObject();
    if (char === "[") return readList();
    if (char === '"') return void readText();
    const other = /^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?|true|false|null)(?![\w.])/.exec(
      json.slice(at, at + 40),
    );
    if (other) at += other[0].length;
    else if (",:}]".includes(char)) stop("The value is missing.");
    else stop(wrongQuote(char) ?? 'Put this text in "quotes".');
  }

  function readText(): string {
    const start = at++;
    while (json[at] !== '"') {
      const char = json[at] ?? "\n";
      if (char === "\n" || char === "\r") {
        stop('A quote " is missing at the end of this text. Every text must be on one line.', start);
      }
      if (char < " ") stop("This text has a tab or another special character in it. Use a space.");
      if (char === "\\") {
        if (!/^\\(?:["\\/bfnrt]|u[\da-fA-F]{4})/.test(json.slice(at, at + 6))) {
          stop("There is a wrong backslash \\ in this text. Delete it.");
        }
        at++;
      }
      at++;
    }
    return json.slice(start + 1, at++);
  }

  function readObject() {
    at++;
    skipSpaces();
    if (json[at] === "}") return void at++;
    do {
      skipSpaces();
      if (json[at] !== '"') stop(wrongQuote(json[at]) ?? 'The name of every field must be in "quotes".');
      const name = readText();
      skipSpaces();
      if (json[at] !== ":") stop(`A colon : is missing after “${name}”.`);
      at++;
      path.push(name);
      readValue();
    } while (goesOn("}"));
  }

  function readList() {
    at++;
    skipSpaces();
    if (json[at] === "]") return void at++;
    let index = 0;
    do {
      path.push(index++);
      readValue();
    } while (goesOn("]"));
  }

  /** After a value: is there another one, or is this the end of the object or list? */
  function goesOn(close: "}" | "]"): boolean {
    const end = at;
    skipSpaces();
    const char = json[at] ?? stop(TOO_SHORT);
    if (char === ",") {
      const comma = at++;
      skipSpaces();
      if (json[at] === close) stop("There is one comma too many after this.", comma);
    } else if (char === close) at++;
    else if (/["{[“”]/.test(char)) stop("A comma is missing after this.", end);
    else if (/[}\]:]/.test(char)) stop(`A ${close} is missing here.`, end);
    else stop('Write a quote inside a text as \\" and not as ".', end);
    path.pop();
    return char === ",";
  }

  try {
    readValue();
  } catch (mistake) {
    return mistake instanceof JsonMistake ? mistake : null;
  }
  const end = at;
  skipSpaces();
  // Normal text may follow. But these signs mean that a bracket before them is wrong.
  return /[,:\]}"]/.test(json[at] ?? "")
    ? new JsonMistake(at, [], "There is more text after the last bracket.")
    : end;
}

function wrongQuote(char: string | undefined): string | null {
  if (char && "“”„‟«»".includes(char)) return 'JSON needs straight quotes " and not curly quotes “ ”.';
  if (char && "'‘’`".includes(char)) return "JSON needs double quotes \" and not single quotes '.";
  return char === "/" ? "JSON cannot have comments. Delete this line." : null;
}
