<script lang="ts">
  import { type ClassValue } from "svelte/elements";

  type Validator = (s: string) => boolean;
  type Submitter = (s: string) => void | Promise<void>;
  type Activation = "focus" | "dblclick" | "manual";

  let {
    value = $bindable(""),
    onSubmit = ((_s: string) => {}) as Submitter,
    validate = ((_s: string) => true) as Validator,
    delay = 600,
    submitOnEnter = true,
    revertOnEscape = true,
    selectOnFocus = false,
    type = "text",

    // NEW: how editing is activated
    editActivation = "focus" as Activation,

    // Rest passthrough
    class: klass,
    ...restProps
  } = $props<{
    value?: string;
    onSubmit?: Submitter;
    validate?: Validator;
    delay?: number;
    submitOnEnter?: boolean;
    revertOnEscape?: boolean;
    selectOnFocus?: boolean;
    type?: string;
    editActivation?: Activation;
    class?: ClassValue;
  }>();

  let el: HTMLInputElement;
  let original = $state(value);
  let composing = $state(false);
  let focused = $state(false);
  let editing = $state(false);
  let lastSubmitted = $state<string | null>(null);
  let timer: ReturnType<typeof setTimeout> | null = null;

  // Track external value changes as the new baseline when not editing
  $effect(() => {
    if (!editing && !focused) original = value;
  });

  function schedule() {
    if (delay <= 0 || !editing) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      if (!composing && validate(value) && value !== lastSubmitted) {
        lastSubmitted = value;
        original = value;
        void onSubmit?.(value);
      }
    }, delay);
  }

  function commit() {
    if (validate(value)) {
      if (value !== lastSubmitted) void onSubmit?.(value);
      original = value;
    } else {
      value = original; // revert if invalid
    }
  }

  function startEditing(select = selectOnFocus) {
    if (editing) return;
    editing = true;
    queueMicrotask(() => {
      el?.focus();
      if (select) el?.select?.();
    });
  }

  function stopEditing(commitChange = true) {
    if (!editing) return;
    if (timer) { clearTimeout(timer); timer = null; }
    if (commitChange) commit();
    editing = false;
    el?.blur();
  }

  // Expose for manual activation if needed
  export { startEditing, stopEditing };

  function onFocus() {
    focused = true;
    original = value;
    if (editActivation === "focus" && !editing) startEditing(selectOnFocus);
  }

  function onBlur() {
    focused = false;
    if (timer) { clearTimeout(timer); timer = null; }
    if (editing) stopEditing(true); // commits or reverts by validate()
  }

  function onInput(e: InputEvent) {
    if (e.isComposing) return;
    if (editing) schedule();
  }

  function onKeydown(e: KeyboardEvent) {
    // Allow keyboard to enter edit in dblclick/manual modes
    if (!editing && (editActivation === "dblclick" || editActivation === "manual")) {
      if (e.key === "Enter" || e.key === "F2") {
        e.preventDefault();
        startEditing(true);
        return;
      }
    }

    if (editing && submitOnEnter && e.key === "Enter") {
      e.preventDefault();
      stopEditing(true);
    } else if (editing && revertOnEscape && e.key === "Escape") {
      e.preventDefault();
      value = original;
      stopEditing(false); // revert already done
    }
  }

  function onDblclick() {
    if (editActivation === "dblclick" && !editing) startEditing(true);
  }
</script>

<input
  bind:this={el}
  bind:value
  type={type}
  readonly={editActivation === "dblclick" && !editing}
  aria-readonly={editActivation === "dblclick" && !editing}
  onfocus={onFocus}
  onblur={onBlur}
  oninput={onInput}
  onkeydown={onKeydown}
  ondblclick={onDblclick}
  oncompositionstart={() => (composing = true)}
  oncompositionend={() => { composing = false; schedule(); }}
  class={klass}
  class:editing={editing}
  {...restProps}
/>
