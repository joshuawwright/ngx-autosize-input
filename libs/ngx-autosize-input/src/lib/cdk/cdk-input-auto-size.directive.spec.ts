import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CdkInputAutosizeDirective } from './cdk-input-auto-size.directive';

@Component({
  imports: [CdkInputAutosizeDirective],
  template: `<input
      cdkInputAutosize
      #autosize="cdkInputAutosize"
      [value]="value()"
      [placeholder]="placeholder()"
      [cdkInputAutosizeMinWidth]="min()"
      [cdkInputAutosizeMaxWidth]="max()"
      [cdkInputAutosizeUsePlaceHolderOnlyWhenEmpty]="onlyWhenEmpty()"
    />
    <span>{{ autosize.cdkInputAutosizeMinWidth() }}</span>`,
})
class Host {
  readonly value = signal('');
  readonly placeholder = signal('hint');
  readonly min = signal<number | undefined>(undefined);
  readonly max = signal<number | undefined>(undefined);
  readonly onlyWhenEmpty = signal(true);
}

describe(CdkInputAutosizeDirective.name, () => {
  beforeEach(() => {
    // JSDOM has no layout. Give each attached measuring clone a width in pixels.
    jest
      .spyOn(Element.prototype, 'scrollWidth', 'get')
      .mockImplementation(function (this: HTMLInputElement) {
        expect(this.isConnected).toBe(true);
        return this.value.length * 10;
      });
  });
  afterEach(() => jest.restoreAllMocks());

  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const element: HTMLInputElement =
      fixture.nativeElement.querySelector('input');
    return { fixture, host: fixture.componentInstance, element };
  }

  it('measures placeholder, native input and deletion, and removes its measuring clones', () => {
    const { fixture, element } = setup();
    expect(element.classList.contains('cdk-input-autosize')).toBe(true);
    expect(element.style.width).toBe('40px');
    for (const [value, expected] of [
      ['longer', '60px'],
      ['a', '10px'],
      ['', '40px'],
    ]) {
      element.value = value;
      element.dispatchEvent(new Event('input'));
      expect(element.style.width).toBe(expected);
      expect(fixture.nativeElement.querySelectorAll('input')).toHaveLength(1);
    }
  });

  it('tracks programmatic values, placeholders and policy changes without an input event', () => {
    const { fixture, host, element } = setup();
    host.value.set('ab');
    fixture.detectChanges();
    expect(element.style.width).toBe('20px');
    host.onlyWhenEmpty.set(false);
    fixture.detectChanges();
    expect(element.style.width).toBe('40px');
    host.placeholder.set('x');
    fixture.detectChanges();
    expect(element.style.width).toBe('20px');
    host.value.set('');
    host.placeholder.set('');
    fixture.detectChanges();
    expect(element.style.width).toBe('0px');
  });

  it('applies and removes bound limits, including a zero maximum', () => {
    const { fixture, host, element } = setup();
    host.min.set(55);
    fixture.detectChanges();
    expect(element.style.width).toBe('55px');
    expect(fixture.nativeElement.querySelector('span').textContent).toBe('55');
    host.max.set(0);
    fixture.detectChanges();
    expect(element.style.width).toBe('0px');
    host.min.set(undefined);
    host.max.set(undefined);
    fixture.detectChanges();
    expect(element.style.width).toBe('40px');
  });
});
