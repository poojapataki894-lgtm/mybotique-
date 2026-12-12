import { jsPDF } from 'jspdf';
import type { Invoice, Payment } from '../types/boutique';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount || 0));
}

export function formatCurrencyExact(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function downloadInvoicePdf(invoice: Invoice, relatedPayments: Payment[] = []): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Dark Navy Header Band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 108, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('BoutiqueEase', 44, 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text('Bespoke Tailoring & Fashion Retail ERP', 44, 70);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('TAX INVOICE', pageWidth - 44, 46, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(invoice.invoiceNumber, pageWidth - 44, 64, { align: 'right' });
  doc.text(`Status: ${invoice.paymentStatus}`, pageWidth - 44, 80, { align: 'right' });

  // Client & Order Summary
  let y = 144;
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text('BILLED TO', 44, y);
  doc.text('ORDER DETAILS', 320, y);

  y += 18;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(invoice.customerName, 44, y);
  doc.text(`Order ${invoice.orderNumber}`, 320, y);

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(invoice.customerContact || invoice.customerEmail || 'Walk-in Client', 44, y);
  doc.text(`Category: ${invoice.garmentCategory || 'Custom Garment'}`, 320, y);

  if (invoice.dueDate) {
    y += 15;
    doc.text(`Due Date: ${invoice.dueDate}`, 320, y);
  }

  // Table header
  y += 38;
  doc.setFillColor(241, 245, 249);
  doc.rect(44, y, pageWidth - 88, 28, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Description', 56, y + 18);
  doc.text('Amount (INR)', pageWidth - 56, y + 18, { align: 'right' });

  // Line items
  y += 46;
  doc.setFont('helvetica', 'normal');
  doc.text(`${invoice.garmentCategory || 'Bespoke Garment'} — ${invoice.orderNumber}`, 56, y);
  doc.text(invoice.totalAmount.toFixed(2), pageWidth - 56, y, { align: 'right' });

  y += 14;
  doc.setDrawColor(226, 232, 240);
  doc.line(44, y, pageWidth - 44, y);

  // Totals
  y += 26;
  doc.text('Total Amount', 340, y);
  doc.text(`INR ${invoice.totalAmount.toFixed(2)}`, pageWidth - 56, y, { align: 'right' });

  y += 20;
  doc.text('Amount Paid', 340, y);
  doc.text(`INR ${invoice.amountPaid.toFixed(2)}`, pageWidth - 56, y, { align: 'right' });

  y += 24;
  doc.setFillColor(255, 247, 237);
  doc.rect(330, y - 15, pageWidth - 374, 26, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Remaining Balance', 340, y + 2);
  doc.text(`INR ${invoice.remainingBalance.toFixed(2)}`, pageWidth - 56, y + 2, { align: 'right' });

  // Payment History
  if (relatedPayments.length > 0) {
    y += 52;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Payment History', 44, y);

    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    relatedPayments.forEach((p) => {
      if (y > 740) {
        doc.addPage();
        y = 54;
      }
      doc.text(`${p.paymentDate}  •  ${p.method}${p.reference ? ` (${p.reference})` : ''}`, 44, y);
      doc.text(`INR ${p.amount.toFixed(2)}`, pageWidth - 56, y, { align: 'right' });
      y += 16;
    });
  }

  if (invoice.notes) {
    y += 30;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Notes', 44, y);
    y += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const wrapped = doc.splitTextToSize(invoice.notes, pageWidth - 88);
    doc.text(wrapped, 44, y);
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Thank you for choosing BoutiqueEase.', pageWidth / 2, 795, {
    align: 'center',
  });

  doc.save(`${invoice.invoiceNumber}.pdf`);
}
