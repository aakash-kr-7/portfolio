const KEY = /\b(?:def|import|export|from|const|final|let|var|return|async|await|class|extends|if|else|for|while|try|catch|finally|throw|new|static|void|override|required|readonly|fun|val|when|null|this|SELECT|FROM|INSERT|UPDATE|CREATE|ALTER|REVOKE|ON|TO|AS|FUNCTION|TABLE|TRIGGER|BEGIN|END|LANGUAGE|RETURNS|RETURN|PERFORM|DECLARE|IF|THEN|NOT|NULL|AFTER|EACH|ROW|EXECUTE|uniform|vec[234]|float|sampler2D|out|in)\b/g;
const STR = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`/g;
/** 0 plain, 1 a word of the language, 2 a string, 3 a comment, per character. */
export function classes(line: string): Uint8Array {
  const c = new Uint8Array(line.length), put = (re: RegExp, k: number): void => { for (const m of line.matchAll(re)) c.fill(k, m.index, m.index + m[0].length); };
  put(KEY, 1); put(STR, 2); const at = line.search(/(^|\s)(\/\/|--|\/\*\*|\*)(\s|$)/); if (at >= 0) c.fill(3, at); return c;
}
