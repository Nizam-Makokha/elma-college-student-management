
export type InvoiceStatus =
  | 'unpaid'
  | 'partial'
  | 'paid'
  | 'cancelled';

export type PaymentMethod =
  | 'cash'
  | 'bank'
  | 'mpesa'
  | 'card'
  | 'other';


export interface FeeInvoice {
  id: number;
  invoice_number: string;
  enrollment: number;
  student_name: string;
  admission_number: string;
  course_name: string;
  amount: string;
  description: string;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  total_paid: string;
  balance: string;
  payment_status: InvoiceStatus;
  created_at: string;
  updated_at: string;
}


export interface CreateInvoice {
  enrollment: number;
  amount: string;
  description: string;
  issue_date: string;
  due_date: string;
}


export interface Payment {
  id: number;
  invoice: number;
  invoice_number: string;
  student_name: string;
  amount: string;
  payment_method: PaymentMethod;
  transaction_reference: string;
  payment_date: string;
  recorded_by: number;
  recorded_by_name: string;
  created_at: string;
}


export interface CreatePayment {
  invoice: number;
  amount: string;
  payment_method: PaymentMethod;
  transaction_reference: string;
  payment_date?: string;
}
