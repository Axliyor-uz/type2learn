/** Files and the clipboard on the learner's computer. Client side only. */

/** Downloads a JSON file. */
export function saveFile(name: string, json: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** The text of a chosen file, or what is wrong with the file. */
export async function readFile(file: File, mostBytes: number): Promise<{ text: string } | { problem: string }> {
  if (file.size > mostBytes) return { problem: "This file is too big. Is it the right one?" };
  try {
    return { text: await file.text() };
  } catch {
    return { problem: "The browser could not read this file." };
  }
}

/** The bytes of a small file, for a text with an unknown encoding. */
export async function readBytes(file: File, mostBytes: number): Promise<{ bytes: Uint8Array } | { problem: string }> {
  if (file.size > mostBytes) return { problem: "This file is too big. Is it the right one?" };
  try {
    return { bytes: new Uint8Array(await file.arrayBuffer()) };
  } catch {
    return { problem: "The browser could not read this file." };
  }
}

/** The answer is false when the browser does not allow it. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Without https, for example on a phone in the same network, only this old way works.
    const field = document.createElement("textarea");
    field.value = text;
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  }
}
