// Tipos para Google Pay API

declare global {
  interface Window {
    google?: {
      payments: {
        api: {
          PaymentsClient: new (options: {
            environment: 'TEST' | 'PRODUCTION';
          }) => google.payments.api.PaymentsClient;
        };
      };
    };
  }
}

declare namespace google {
  namespace payments {
    namespace api {
      interface PaymentsClient {
        isReadyToPay(request: IsReadyToPayRequest): Promise<IsReadyToPayResponse>;
        loadPaymentData(request: PaymentDataRequest): Promise<PaymentData>;
        createButton(options: ButtonOptions): HTMLElement;
      }

      interface IsReadyToPayRequest {
        apiVersion: number;
        apiVersionMinor: number;
        allowedPaymentMethods: PaymentMethod[];
        existingPaymentMethodRequired?: boolean;
      }

      interface IsReadyToPayResponse {
        result: boolean;
        paymentMethodPresent?: boolean;
      }

      interface PaymentMethod {
        type: 'CARD' | 'PAYPAL';
        parameters: CardParameters;
        tokenizationSpecification?: TokenizationSpecification;
      }

      interface CardParameters {
        allowedAuthMethods: string[];
        allowedCardNetworks: string[];
        billingAddressRequired?: boolean;
        billingAddressParameters?: BillingAddressParameters;
      }

      interface BillingAddressParameters {
        format?: 'MIN' | 'FULL';
        phoneNumberRequired?: boolean;
      }

      interface TokenizationSpecification {
        type: 'PAYMENT_GATEWAY' | 'DIRECT';
        parameters: {
          gateway?: string;
          gatewayMerchantId?: string;
          [key: string]: any;
        };
      }

      interface PaymentDataRequest {
        apiVersion: number;
        apiVersionMinor: number;
        allowedPaymentMethods: PaymentMethod[];
        transactionInfo: TransactionInfo;
        merchantInfo: MerchantInfo;
        callbackIntents?: string[];
      }

      interface TransactionInfo {
        countryCode: string;
        currencyCode: string;
        totalPriceStatus: 'NOT_CURRENTLY_KNOWN' | 'ESTIMATED' | 'FINAL';
        totalPrice: string;
        totalPriceLabel?: string;
        checkoutOption?: 'DEFAULT' | 'COMPLETE_IMMEDIATE_PURCHASE';
      }

      interface MerchantInfo {
        merchantId?: string;
        merchantName: string;
        merchantOrigin?: string;
      }

      interface PaymentData {
        apiVersion: number;
        apiVersionMinor: number;
        paymentMethodData: PaymentMethodData;
        email?: string;
        shippingAddress?: Address;
      }

      interface PaymentMethodData {
        type: 'CARD' | 'PAYPAL';
        description: string;
        info: CardInfo;
        tokenizationData: TokenizationData;
      }

      interface CardInfo {
        cardNetwork: string;
        cardDetails: string;
        billingAddress?: Address;
      }

      interface TokenizationData {
        type: 'PAYMENT_GATEWAY' | 'DIRECT';
        token: string;
      }

      interface Address {
        name?: string;
        address1?: string;
        address2?: string;
        address3?: string;
        locality?: string;
        administrativeArea?: string;
        postalCode?: string;
        countryCode?: string;
        phoneNumber?: string;
      }

      interface ButtonOptions {
        buttonColor?: 'default' | 'black' | 'white';
        buttonType?: 'long' | 'short';
        buttonSizeMode?: 'static' | 'fill';
        onClick: () => void;
        allowedPaymentMethods: PaymentMethod[];
      }
    }
  }
}

export {};
