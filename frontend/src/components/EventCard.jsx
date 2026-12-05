import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import MockPaymentModal from './MockPaymentModal';
import { initiateEventPayment, completeMockPayment } from '../utils/razorpay';

const rotations = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'];

const EventCard = ({ event, index = 0, onRegistered }) => {
  const navigate = useNavigate();
  const rotation = rotations[index % rotations.length];
  const { user } = useAuth();
  const [status, setStatus] = useState('idle'); // idle | loading | done
  const [error, setError] = useState('');
  const [mockOrder, setMockOrder] = useState(null);
  const [verifyingMock, setVerifyingMock] = useState(false);

  const eventId = event._id || event.id;
  const isPaid = Number(event.fee || 0) > 0;

  const handleRegister = async (e) => {
    e.stopPropagation();
    setStatus('loading');
    setError('');
    try {
      if (!isPaid) {
        await api.post(`/registrations/${eventId}`);
        setStatus('done');
        onRegistered?.();
        return;
      }

      await initiateEventPayment({
        event,
        user,
        onMockOrder: (order) => {
          setMockOrder(order);
          setStatus('idle');
        },
        onSuccess: () => {
          setStatus('done');
          onRegistered?.();
        },
        onError: (msg) => {
          setError(msg);
          setStatus('idle');
        },
        onDismiss: () => {
          setStatus('idle');
        },
        onVerifying: (busy) => {
          setStatus(busy ? 'loading' : 'idle');
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
      setStatus('idle');
    }
  };

  const handleConfirmMockPayment = async () => {
    if (!mockOrder) return;
    setVerifyingMock(true);
    setError('');
    try {
      await completeMockPayment({
        orderId: mockOrder.orderId || mockOrder.id,
        eventId,
      });
      setMockOrder(null);
      setStatus('done');
      onRegistered?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to complete simulated payment.'));
    } finally {
      setVerifyingMock(false);
    }
  };

  const handleClick = () => {
    const targetId = event._id || event.id;
    if (targetId) {
      navigate(`/events/${targetId}`);
    } else if (event.title) {
      navigate(`/events/${encodeURIComponent(event.title)}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const formattedDate = event.startDate
    ? new Date(event.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : 'Upcoming';

  return (
    <>
      <motion.div
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, delay: index * 0.08 }}
        whileHover={{ rotate: 0, scale: 1.03 }}
        className={`${rotation} bg-bg-light dark:bg-[#1A1A1E] border border-border-light dark:border-border-dark rounded-2xl p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent`}
      >
        <span className="inline-block font-mono text-xs uppercase tracking-wider bg-sticker text-ink-light px-2 py-1 rounded-full mb-3 font-semibold">
          {event.category || 'Event'}
        </span>
        <h3 className="font-display text-lg font-semibold mb-1 truncate">{event.title}</h3>
        <p className="text-sm opacity-70 mb-3 line-clamp-2">{event.description}</p>
        <div className="flex items-center justify-between text-xs font-mono opacity-60 mb-4">
          <span>{formattedDate}</span>
          <span>{event.fee === 0 ? 'Free' : `₹${event.fee || 0}`}</span>
        </div>

        {error && <p className="text-xs text-red-500 mb-2">{error}</p>}

        {user?.role === 'student' && (
          <button
            onClick={handleRegister}
            disabled={status !== 'idle'}
            className="w-full py-2 rounded-full bg-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {status === 'done'
              ? 'Registered ✓'
              : status === 'loading'
              ? 'Processing...'
              : isPaid
              ? `Pay ₹${event.fee} & Register`
              : 'Register'}
          </button>
        )}
      </motion.div>

      <MockPaymentModal
        show={Boolean(mockOrder)}
        eventTitle={event.title}
        fee={event.fee}
        orderId={mockOrder?.orderId || mockOrder?.id}
        processing={verifyingMock}
        onClose={() => setMockOrder(null)}
        onConfirm={handleConfirmMockPayment}
      />
    </>
  );
};

export default EventCard;
