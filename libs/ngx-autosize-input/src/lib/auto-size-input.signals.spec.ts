import 'jest-canvas-mock';
import {
  Component,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { AutoSizeInputDirective } from './auto-size-input.directive';
import {
  AUTO_SIZE_INPUT_OPTIONS,
  DEFAULT_AUTO_SIZE_INPUT_OPTIONS,
} from './auto-size-input.options';

@Component({
  imports: [AutoSizeInputDirective],
  template: `<div>
    <input
      autoSizeInput
      [value]="value()"
      [placeholder]="placeholder()"
      [includePlaceholder]="includePlaceholder()"
      [usePlaceHolderWhenEmpty]="onlyWhenEmpty()"
      [extraWidth]="extra()"
      [setParentWidth]="parent()"
      style="padding: 0"
    />
  </div>`,
})
class Host {
  readonly value = signal('a');
  readonly placeholder = signal('hint');
  readonly includePlaceholder = signal(true);
  readonly onlyWhenEmpty = signal(false);
  readonly extra = signal(0);
  readonly parent = signal(false);
}

@Component({
  imports: [AutoSizeInputDirective, ReactiveFormsModule],
  template: `<input
    autoSizeInput
    [formControl]="control()"
    [useValueProperty]="useNative()"
    style="padding: 0"
  />`,
})
class FormHost {
  readonly control = signal(new FormControl('first'));
  readonly useNative = signal(false);
}

describe('autoSizeInput signal bindings', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    })
  );

  it('updates the width from bindings and DOM values without a keyboard event', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    const element: HTMLInputElement =
      fixture.nativeElement.querySelector('input');
    await fixture.whenStable();
    expect(element.style.width).toBe('4px');
    host.onlyWhenEmpty.set(true);
    await fixture.whenStable();
    expect(element.style.width).toBe('1px');
    host.value.set('');
    await fixture.whenStable();
    expect(element.style.width).toBe('4px');
    host.includePlaceholder.set(false);
    host.extra.set(7);
    await fixture.whenStable();
    expect(element.style.width).toBe('7px');
    host.includePlaceholder.set(true);
    host.placeholder.set('longer');
    host.parent.set(true);
    await fixture.whenStable();
    expect(element.parentElement?.style.width).toBe('13px');
  });

  it('uses injected defaults for omitted inputs and gives template bindings precedence', () => {
    const options = {
      ...DEFAULT_AUTO_SIZE_INPUT_OPTIONS,
      extraWidth: 20,
      minWidth: 10,
    };
    TestBed.overrideProvider(AUTO_SIZE_INPUT_OPTIONS, { useValue: options });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const debug = fixture.debugElement.query(
      By.directive(AutoSizeInputDirective)
    );
    const directive = debug.injector.get(AutoSizeInputDirective);
    expect(directive.options).toBe(options);
    expect(directive.minWidth()).toBe(10);
    expect(directive.extraWidth()).toBe(0);
    expect(debug.nativeElement.style.width).toBe('10px');
  });

  it('uses the displayed native value when it differs from the form model', () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.detectChanges();
    const element: HTMLInputElement =
      fixture.nativeElement.querySelector('input');
    element.value = 'formatted label';
    element.dispatchEvent(new Event('input'));
    // Programmatic formatting can also occur without a native input event.
    fixture.componentInstance.control().setValue('model');
    element.value = 'formatted label';
    fixture.componentInstance.useNative.set(true);
    fixture.detectChanges();
    expect(element.style.width).toBe('15px');
    fixture.componentInstance.useNative.set(false);
    fixture.detectChanges();
    expect(element.style.width).toBe('5px');
  });

  it('follows a replacement control and releases subscriptions on destroy', () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.detectChanges();
    const element: HTMLInputElement =
      fixture.nativeElement.querySelector('input');
    const old = fixture.componentInstance.control();
    const current = new FormControl('new');
    fixture.componentInstance.control.set(current);
    fixture.detectChanges();
    expect(element.style.width).toBe('3px');
    const readStyle = jest.spyOn(window, 'getComputedStyle');
    try {
      old.setValue('unbound');
      expect(readStyle).not.toHaveBeenCalled();
      current.setValue('longer');
      expect(element.style.width).toBe('6px');
      fixture.destroy();
      readStyle.mockClear();
      current.reset();
      expect(readStyle).not.toHaveBeenCalled();
    } finally {
      readStyle.mockRestore();
    }
  });

  it('still applies box sizing when a canvas context is unavailable', () => {
    const context = jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);
    try {
      const fixture = TestBed.createComponent(Host);
      fixture.componentInstance.extra.set(5);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('input').style.width).toBe(
        '5px'
      );
    } finally {
      context.mockRestore();
    }
  });
});
