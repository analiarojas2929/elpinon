// Declaraciones de tipos para Google Pay API
declare global {
  interface Window {
    google?: {
      payments?: {
        api: {
          PaymentsClient: new (config: GooglePayClientConfig) => GooglePaymentsClient;
        };
      };
    };
  }
}

interface GooglePayClientConfig {
  environment: 'TEST' | 'PRODUCTION';
}

interface GooglePaymentsClient {
  isReadyToPay(request: IsReadyToPayRequest): Promise<IsReadyToPayResponse>;
  loadPaymentData(request: PaymentDataRequest): Promise<PaymentData>;
  createButton(options: ButtonOptions): HTMLElement;
}

interface IsReadyToPayRequest {
  apiVersion: number;
  apiVersionMinor: number;
  allowedPaymentMethods: PaymentMethod[];
}

interface IsReadyToPayResponse {
  result: boolean;
}

interface PaymentMethod {
  type: 'CARD' | 'PAYPAL';
  parameters: {
    allowedAuthMethods: ('PAN_ONLY' | 'CRYPTOGRAM_3DS')[];
    allowedCardNetworks: ('VISA' | 'MASTERCARD' | 'AMEX' | 'DISCOVER' | 'JCB')[];
  };
  tokenizationSpecification?: TokenizationSpecification;
}

interface TokenizationSpecification {
  type: 'PAYMENT_GATEWAY' | 'DIRECT';
  parameters: {
    gateway?: string;
    gatewayMerchantId?: string;
    protocolVersion?: string;
    publicKey?: string;
  };
}

interface PaymentDataRequest extends IsReadyToPayRequest {
  merchantInfo: {
    merchantId?: string;  // Opcional en modo TEST, requerido en PRODUCTION
    merchantName: string;
  };
  transactionInfo: {
    totalPriceStatus: 'FINAL' | 'ESTIMATED' | 'NOT_CURRENTLY_KNOWN';
    totalPriceLabel?: string;
    totalPrice: string;
    currencyCode: string;
    countryCode: string;
  };
  emailRequired?: boolean;
  shippingAddressRequired?: boolean;
  shippingAddressParameters?: {
    allowedCountryCodes?: string[];
    phoneNumberRequired?: boolean;
  };
}

interface PaymentData {
  apiVersion: number;
  apiVersionMinor: number;
  paymentMethodData: {
    type: 'CARD';
    description: string;
    info: {
      cardNetwork: string;
      cardDetails: string;
      billingAddress?: {
        name?: string;
        postalCode?: string;
        countryCode?: string;
        phoneNumber?: string;
        address1?: string;
        address2?: string;
        address3?: string;
        locality?: string;
        administrativeArea?: string;
        sortingCode?: string;
      };
    };
    tokenizationData: {
      type: string;
      token: string;
    };
  };
  email?: string;
  shippingAddress?: {
    name?: string;
    postalCode?: string;
    countryCode?: string;
    phoneNumber?: string;
    address1?: string;
    address2?: string;
    address3?: string;
    locality?: string;
    administrativeArea?: string;
    sortingCode?: string;
  };
}

interface ButtonOptions {
  onClick: () => void;
  allowedPaymentMethods: PaymentMethod[];
  buttonType?: 'buy' | 'book' | 'checkout' | 'donate' | 'order' | 'pay' | 'plain' | 'subscribe';
  buttonColor?: 'default' | 'black' | 'white';
  buttonSizeMode?: 'fill' | 'static';
  buttonLocale?: string;
}

export {};
