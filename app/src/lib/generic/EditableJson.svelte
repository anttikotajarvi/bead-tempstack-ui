<!-- src/lib/components/EditableJson.svelte -->
<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import hljs from "highlight.js/lib/core";
  import { tick } from "svelte";

  export type ValidateResult<T> =
    | boolean
    | { ok: true; value: T }
    | { ok: false; error?: string };

  export type Validator<T> = (raw: string, prev: T) => ValidateResult<T>;

  let {
    value = $bindable() as unknown,
    validate,
    lang = "json",
    format = (v: any) => JSON.stringify(v, null, 2),
    placeholder = "",
    selectOnEdit = false,
    submitOnEnter = true,
    revertOnEscape = true,
    disabled = false,
    class: klass
  } = $props<{
    value: any;
    validate: Validator<any>;
    lang?: "json" | "javascript";
    format?: (v: any) => string;
    placeholder?: string;
    selectOnEdit?: boolean;
    submitOnEnter?: boolean;
    revertOnEscape?: boolean;
    disabled?: boolean;
    class?: ClassValue;
  }>();

  let el: HTMLElement;

  let editing = $state(false);
  let focused = $state(false);
  let composing = $state(false);

  // baseline for revert
  let originalValue = $state<any>(value);
  let originalText = $state<string>(format(value));

  // current editable text (always plain text)
  let raw = $state<string>(originalText);

  let error = $state<string | null>(null);

  function setLang(node: HTMLElement) {
    node.classList.remove("language-json", "language-javascript");
    node.classList.add(`language-${lang}`);
  }

  function renderPlain(text: string) {
    if (!el) return;
    el.textContent = text;
  }

  function renderHighlighted(text: string) {
    if (!el) return;
    setLang(el);
    // IMPORTANT: always start from plain text, then highlight.js will inject spans
    el.textContent = text;
    hljs.highlightElement(el);
  }

  function selectAll(node: HTMLElement) {
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }

  function startEditing() {
    if (disabled || editing) return;

    // lock baseline at edit start
    originalValue = value;
    originalText = format(value);
    raw = originalText;
    error = null;

    editing = true;
    el.setAttribute("contenteditable", "true");

    // remove spans: edit mode must be plain text
    renderPlain(raw);

    queueMicrotask(() => {
      el.focus();
      if (selectOnEdit) selectAll(el);
    });
  }

  async function stopEditingAndDisplay(textToShow: string) {
    editing = false;
    el.setAttribute("contenteditable", "false");
    await tick(); // ensure contenteditable flips before highlight
    renderHighlighted(textToShow);
  }

  function revert() {
    raw = originalText;
    value = originalValue;
    error = null;
  }

  function normalize(res: ValidateResult<any>, rawText: string): { ok: true; value: any } | { ok: false; error?: string } {
    if (res === true) {
      try {
        return { ok: true, value: JSON.parse(rawText) };
      } catch {
        return { ok: false, error: "Invalid JSON" };
      }
    }
    if (res === false) return { ok: false, error: "Invalid" };
    return res.ok ? res : { ok: false, error: res.error ?? "Invalid" };
  }

  async function commitOrRevert() {
    if (!editing || composing) return;

    const current = raw;
    const res = normalize(validate(current, originalValue), current);

    if (res.ok) {
      value = res.value;
      originalValue = res.value;
      originalText = format(res.value);
      raw = originalText;
      error = null;
      await stopEditingAndDisplay(originalText);
    } else {
      error = res.error ?? "Invalid";
      revert();
      await stopEditingAndDisplay(originalText);
    }
  }

  function onInput(e: Event) {
    if (!editing) return; // ignore hljs DOM mutations in display mode
    if ((e as InputEvent).isComposing) return;
    raw = el.textContent ?? "";
    error = null;
  }

  function onKeydown(e: KeyboardEvent) {
    if (!editing) {
      if (!disabled && (e.key === "Enter" || e.key === "F2")) {
        e.preventDefault();
        startEditing();
      }
      return;
    }

    if (submitOnEnter && e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void commitOrRevert();
      return;
    }

    if (revertOnEscape && e.key === "Escape") {
      e.preventDefault();
      revert();
      void stopEditingAndDisplay(originalText);
      return;
    }
  }

  function onDblclick() {
    startEditing();
  }

  function onFocus() {
    focused = true;
  }

  function onBlur() {
    focused = false;
    if (editing) void commitOrRevert();
  }

  function onPointerLeave() {
    if (editing) void commitOrRevert();
  }

  // External value updates: update baseline + rerender (only when not editing)
  $effect(() => {
    if (!editing && !focused) {
      originalValue = value;
      originalText = format(value);
      raw = originalText;
      error = null;
      queueMicrotask(() => renderHighlighted(originalText));
    }
  });

  // Initial render once element exists
  $effect(() => {
    if (el && !editing) queueMicrotask(() => renderHighlighted(raw));
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<pre class="m-0">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <code
    bind:this={el}
    tabindex={disabled ? undefined : 0}
    class={klass}
    aria-readonly={!editing}
    onfocus={onFocus}
    onblur={onBlur}
    onpointerleave={onPointerLeave}
    onkeydown={onKeydown}
    ondblclick={onDblclick}
    oninput={onInput}
    oncompositionstart={() => (composing = true)}
    oncompositionend={() => (composing = false)}
  >
    {#if !raw.trim().length && placeholder}
      {placeholder}
    {/if}
  </code>
</pre>

{#if error && editing}
  <div class="mt-1 text-[10px] text-destructive">{error}</div>
{/if}
