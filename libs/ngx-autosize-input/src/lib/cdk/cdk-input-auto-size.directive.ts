import {
  afterEveryRender,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';

@Directive({
  selector: 'input[cdkInputAutosize]',
  exportAs: 'cdkInputAutosize',
  host: {
    class: 'cdk-input-autosize',
    '[style.width]': '_initialWidth',
    '(input)': '_resizeToFitContent()',
  },
})
export class CdkInputAutosizeDirective {
  readonly cdkInputAutosizeMinWidth = input<number>();
  readonly cdkInputAutosizeMaxWidth = input<number>();
  readonly cdkInputAutosizeUsePlaceHolderOnlyWhenEmpty = input(true);
  protected _initialWidth = '0px';

  private readonly element =
    inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly empty = signal(true);
  private readonly inputWidth = signal(0);
  private readonly placeholderWidth = signal(0);
  private readonly width = computed(() => {
    const measured = this.cdkInputAutosizeUsePlaceHolderOnlyWhenEmpty()
      ? this.empty()
        ? this.placeholderWidth()
        : this.inputWidth()
      : Math.max(this.inputWidth(), this.placeholderWidth());
    const min = this.cdkInputAutosizeMinWidth() ?? -Infinity;
    const max = this.cdkInputAutosizeMaxWidth() ?? Infinity;
    return Math.min(Math.max(measured, min), max);
  });

  constructor() {
    // Native value, placeholder and computed styles can change without an input event.
    afterEveryRender(() => this._resizeToFitContent());
  }

  protected _createInputWithValue(value: string) {
    const clone = this.element.cloneNode(false) as HTMLInputElement;
    clone.value = value;
    clone.style.position = 'absolute';
    clone.style.border = 'none';
    clone.style.padding = '0';
    clone.style.height = '';
    clone.style.minWidth = '';
    clone.style.width = '0px';
    clone.style.maxWidth = '';
    this.element.parentNode?.appendChild(clone);
    return clone;
  }

  protected _getWidths() {
    const inputClone = this._createInputWithValue(this.element.value);
    const placeholderClone = this._createInputWithValue(
      this.element.placeholder
    );
    const inputWidth = inputClone.scrollWidth;
    const placeholderWidth = placeholderClone.scrollWidth;
    inputClone.remove();
    placeholderClone.remove();
    return { inputWidth, placeholderWidth };
  }

  protected _resizeToFitContent() {
    const { inputWidth, placeholderWidth } = this._getWidths();
    this.inputWidth.set(inputWidth);
    this.placeholderWidth.set(placeholderWidth);
    this.empty.set(this.element.value === '');
    const width = `${this.width()}px`;
    if (this.element.style.width !== width) this.element.style.width = width;
  }
}
