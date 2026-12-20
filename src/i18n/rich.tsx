import { Fragment } from "react";

/**
 * Фраза с вставками: «\n» становится переносом строки, «{имя}» заменяется на переданный элемент.
 * Так предложение переводится целиком, и порядок слов в другом языке может быть своим.
 */
export function rich(text: string, parts: Record<string, React.ReactNode> = {}): React.ReactNode {
  return text.split("\n").map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line.split(/(\{\w+\})/).map((piece, j) => {
        const m = /^\{(\w+)\}$/.exec(piece);
        return <Fragment key={j}>{m && m[1] in parts ? parts[m[1]] : piece}</Fragment>;
      })}
    </Fragment>
  ));
}
