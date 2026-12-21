import { startTransition, type FormEvent } from "react";

/**
 * React очищает форму, когда серверное действие ответило. Если ответ был ошибкой, человек теряет всё, что набрал.
 * Этот обработчик отправляет форму сам: поля остаются как есть, а нажатая кнопка (name и value) попадает в данные.
 * Без JavaScript форма уходит обычным путём через action.
 */
export function keepForm(act: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => act(fd));
  };
}
