import { Pipe, PipeTransform } from '@angular/core';
import { MOVEMENT_LABELS, ORDER_STATUS_LABELS, ROLE_LABELS, TAX_RATE_LABELS } from '../core/models';

const MAPS: Record<string, Record<string, string>> = {
  tax: TAX_RATE_LABELS, movement: MOVEMENT_LABELS, status: ORDER_STATUS_LABELS, role: ROLE_LABELS
};

/** Translates enum values into Spanish labels: {{ value | label:'status' }} */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined, kind: 'tax' | 'movement' | 'status' | 'role'): string {
    return value ? (MAPS[kind][value] ?? value) : '';
  }
}
