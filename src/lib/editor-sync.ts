/**
 * Keeps a controlled rich-text editor from fighting the person typing in it.
 *
 * The editor reports every change up (`typed`), the parent hands it back as `value`, and the
 * editor must not be set to that value again: parsing the HTML back in trims a trailing space, so
 * "Hello " became "Hello" on every keystroke and nobody could type a space. Only a value that
 * came from outside the editor (a loaded draft, another tab) replaces its content.
 */
export type EditorSync = {
  /** Record what the editor itself just produced. */
  typed: (html: string) => void;
  /** True when `value` came from outside and the editor content should be replaced. */
  shouldReplace: (value: string) => boolean;
};

export function createEditorSync(initial: string): EditorSync {
  let known = initial;
  return {
    typed: (html) => {
      known = html;
    },
    shouldReplace: (value) => {
      if (value === known) return false;
      known = value;
      return true;
    },
  };
}
