import api, { getErrorMessage } from '../api/axios';

/**
 * Dynamically loads the official Razorpay Checkout script if not already present in the window.
 * @returns {Promise<boolean>} Resolves to true when the script is loaded successfully.
 */
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      return resolve(true);
    }

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const existingScript =
      document.getElementById('razorpay-checkout-js') ||
      document.querySelector('script[src*="checkout.razorpay.com"]');

    if (existingScript && existingScript.dataset.failed !== 'true') {
      const timer = setTimeout(() => {
        finish(Boolean(window.Razorpay));
      }, 6000);

      existingScript.addEventListener('load', () => {
        clearTimeout(timer);
        finish(Boolean(window.Razorpay));
      });
      existingScript.addEventListener('error', () => {
        clearTimeout(timer);
        existingScript.dataset.failed = 'true';
        finish(false);
      });
      return;
    }

    if (existingScript && existingScript.dataset.failed === 'true') {
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;

    const timer = setTimeout(() => {
      finish(Boolean(window.Razorpay));
    }, 6000);

    script.onload = () => {
      clearTimeout(timer);
      finish(Boolean(window.Razorpay));
    };

    script.onerror = () => {
      clearTimeout(timer);
      script.dataset.failed = 'true';
      console.warn('Failed to load external Razorpay checkout script.');
      finish(false);
    };

    document.body.appendChild(script);
  });
};

/**
 * Creates a backend payment order and opens either the Mock Checkout modal or live Razorpay Checkout.
 */
export const initiateEventPayment = async ({
  event,
  user,
  onMockOrder,
  onSuccess,
  onError,
  onDismiss,
  onVerifying,
}) => {
  const eventId = event._id || event.id;
  const orderRes = await api.post('/payments/create-order', { eventId });
  const { order, keyId, isMock } = orderRes.data;

  // Mock/Simulation mode when backend does not have live Razorpay keys
  if (isMock || !keyId || String(keyId).startsWith('rzp_test_mock_')) {
    onMockOrder?.(order);
    return { mode: 'mock', order };
  }

  // Live Razorpay Checkout mode
  const isScriptLoaded = await loadRazorpayScript();
  if (!isScriptLoaded || !window.Razorpay) {
    throw new Error('Razorpay checkout failed to load. Please disable ad blockers or check your connection and try again.');
  }

  const options = {
    key: keyId,
    amount: order.amount,
    currency: order.currency || 'INR',
    name: 'Arena.AIML',
    description: `Registration for ${event.title}`,
    order_id: order.orderId || order.id,
    handler: async (response) => {
      try {
        onVerifying?.(true);
        const verifyRes = await api.post('/payments/verify', {
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
          eventId,
        });
        await onSuccess?.(verifyRes.data);
      } catch (vErr) {
        onError?.(getErrorMessage(vErr, 'Payment verification failed.'));
      } finally {
        onVerifying?.(false);
      }
    },
    prefill: {
      name: user?.name || '',
      email: user?.email || '',
    },
    theme: {
      color: '#6366f1',
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
  };

  const razorpayInstance = new window.Razorpay(options);
  razorpayInstance.on('payment.failed', (response) => {
    onError?.(response.error?.description || 'Payment transaction failed or was cancelled.');
  });
  razorpayInstance.open();
  return { mode: 'razorpay', order };
};

/**
 * Verifies a simulated checkout order against the backend.
 */
export const completeMockPayment = async ({ orderId, eventId }) => {
  const res = await api.post('/payments/verify', {
    razorpayOrderId: orderId,
    razorpayPaymentId: `pay_mock_${Date.now()}`,
    razorpaySignature: `sig_mock_${Date.now()}`,
    eventId,
  });
  return res.data;
};
