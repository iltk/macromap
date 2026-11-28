import { notify } from "../../stores/notify";
import { orderSnapshot, restoreOrder } from "../../stores/order";

/** Runs an order change and offers Undo, which restores the order exactly as it was. */
export function undoable(message: string, change: () => void) {
  const before = orderSnapshot();
  change();
  notify(message, (close) => (
    <button
      type="button"
      onClick={() => {
        restoreOrder(before);
        close();
      }}
      className="shrink-0 font-semibold text-white underline underline-offset-2"
    >
      Undo
    </button>
  ));
}

/** Same, for changes outside the order that bring their own restore. */
export function undoableWith(message: string, change: () => void, restore: () => void) {
  change();
  notify(message, (close) => (
    <button
      type="button"
      onClick={() => {
        restore();
        close();
      }}
      className="shrink-0 font-semibold text-white underline underline-offset-2"
    >
      Undo
    </button>
  ));
}
