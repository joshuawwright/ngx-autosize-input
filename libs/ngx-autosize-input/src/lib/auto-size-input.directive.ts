import {
  afterEveryRender,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  Renderer2,
  signal,
} from '@angular/core';
import { AbstractControl, NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  AUTO_SIZE_INPUT_OPTIONS,
  DEFAULT_AUTO_SIZE_INPUT_OPTIONS,
} from './auto-size-input.options';
import { Border } from './border';
import { Padding } from './padding';

@Directive({
  selector: '[autoSizeInput]',
  host: { '(input)': 'onInput()' },
})
export class AutoSizeInputDirective {
  readonly options =
    inject(AUTO_SIZE_INPUT_OPTIONS, { optional: true }) ?? undefined;
  private readonly defaults = this.options ?? DEFAULT_AUTO_SIZE_INPUT_OPTIONS;

  readonly extraWidth = input(this.defaults.extraWidth);
  readonly includeBorders = input(this.defaults.includeBorders);
  readonly includePadding = input(this.defaults.includePadding);
  readonly includePlaceholder = input(this.defaults.includePlaceholder);
  readonly maxWidth = input(this.defaults.maxWidth);
  readonly minWidth = input(this.defaults.minWidth);
  readonly setParentWidth = input(this.defaults.setParentWidth);
  readonly usePlaceHolderWhenEmpty = input(
    this.defaults.usePlaceHolderWhenEmpty
  );
  readonly useValueProperty = input(false);

  private readonly element =
    inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly ngControl = inject(NgControl, { optional: true });
  private control: AbstractControl | null = null;
  private subscription?: Subscription;

  private readonly value = signal('');
  private readonly placeholder = signal('');
  private readonly font = signal('');
  private readonly letterSpacing = signal('');
  private readonly boxWidth = signal(0);

  private readonly context = computed(() =>
    this.element.ownerDocument.createElement('canvas').getContext('2d')
  );
  private readonly valueWidth = computed(() => this.measureText(this.value()));
  private readonly placeholderWidth = computed(() =>
    this.measureText(this.placeholder())
  );
  private readonly width = computed(() => {
    const extra = this.extraWidth() + this.boxWidth();
    const width = this.valueWidth() + extra;
    if (this.minWidth() > 0 && width < this.minWidth()) return this.minWidth();
    if (this.maxWidth() > 0 && width > this.maxWidth()) return this.maxWidth();

    if (
      this.includePlaceholder() &&
      this.placeholder() &&
      (!this.value() || !this.usePlaceHolderWhenEmpty())
    ) {
      return Math.max(width, this.placeholderWidth() + extra);
    }
    return width;
  });

  constructor() {
    afterEveryRender(() => {
      // FormControlDirective can receive a different control on a later render.
      const control = this.ngControl?.control ?? null;
      if (control !== this.control) {
        this.subscription?.unsubscribe();
        this.control = control;
        this.subscription = control?.valueChanges.subscribe(() =>
          this.resize()
        );
      }
      this.resize();
    });
    inject(DestroyRef).onDestroy(() => this.subscription?.unsubscribe());
  }

  onInput(): void {
    this.resize();
  }

  private resize(): void {
    const element = this.element;
    const value = this.useValueProperty() ? element.value : this.control?.value;
    this.value.set(String(value || element.value || ''));
    this.placeholder.set(element.placeholder);
    const style = getComputedStyle(element);
    this.font.set(
      `${style.fontStyle} ${style.fontVariant} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    );
    this.letterSpacing.set(style.letterSpacing);
    const pixels = (property: string) =>
      parseInt(style.getPropertyValue(property), 10) || 0;
    const borders = this.includeBorders()
      ? pixels(Border.left) + pixels(Border.right)
      : 0;
    const padding = this.includePadding()
      ? pixels(Padding.left) + pixels(Padding.right)
      : 0;
    this.boxWidth.set(borders + padding);
    const target = this.setParentWidth() ? element.parentElement : element;
    const width = `${this.width()}px`;
    if (target && target.style.width !== width) {
      this.renderer.setStyle(target, 'width', width);
    }
  }

  private measureText(text: string): number {
    const context = this.context();
    if (!context) return 0;
    context.font = this.font();
    context.letterSpacing = this.letterSpacing();
    return context.measureText(text).width;
  }
}
