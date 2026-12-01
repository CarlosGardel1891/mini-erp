import { ApiService } from '../../core/api.service';

/** Fetches the invoice PDF with the auth header and triggers a browser download. */
export function downloadInvoice(api: ApiService, id: number, number: string) {
  api.invoicePdf(id).subscribe(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factura-${number}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  });
}
