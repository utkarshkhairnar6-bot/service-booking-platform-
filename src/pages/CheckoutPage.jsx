import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { bookingsAPI } from '../services/api';
import { Loader2, Calendar, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';

export default function CheckoutPage() {
    const { user } = useAuth();
    const { cartItems, clearCart, total, subtotal, tax, platformFee } = useCart();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [step, setStep] = useState(1); // 1: Details, 2: Processing, 3: Success

    const [form, setForm] = useState({
        address: user?.address || '', // Assuming user object might have address
        date: '',
        time: '',
        notes: ''
    });

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleConfirmBooking = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            // Create a booking for each item in the cart
            // Since our backend handles one service per booking
            const promises = cartItems.map(item => {
                return bookingsAPI.create({
                    service: item._id, // API mapping handles this to service_id
                    date: form.date,
                    time: form.time,
                    address: form.address,
                    notes: form.notes
                });
            });

            const results = await Promise.all(promises);

            // Assuming success if no error thrown
            console.log('Bookings created:', results);

            // Clear cart
            clearCart();

            // Redirect to first booking created or dashboard
            // If multiple, maybe dashboard is better.
            // Requirement says "Redirect to BookingStatusPage"
            // If multiple bookings, which one?
            // I'll redirect to the first booking ID.
            if (results.length > 0) {
                const firstBookingId = results[0].data._id;
                navigate(`/bookings/${firstBookingId}`);
            } else {
                navigate('/dashboard');
            }

        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to process booking. Please try again.');
            setLoading(false);
        }
    };

    useEffect(() => {
        if (cartItems.length === 0 && !loading) {
            navigate('/cart');
        }
    }, [cartItems, navigate, loading]);

    if (cartItems.length === 0 && !loading) return null; // Prevent rendering empty form briefly


    return (
        <div className="section-container py-12 animate-fade-in max-w-4xl">
            <h1 className="text-3xl font-bold text-surface-900 mb-8">Checkout</h1>

            <div className="grid gap-12 lg:grid-cols-2">

                {/* Form */}
                <div className="space-y-8">
                    <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm">
                        <h2 className="text-xl font-bold text-surface-900 mb-6 flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-primary-600" />
                            Service Location
                        </h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Full Address</label>
                                <textarea
                                    name="address"
                                    value={form.address}
                                    onChange={handleChange}
                                    required
                                    rows={3}
                                    placeholder="Enter your complete address..."
                                    className="input-field resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm">
                        <h2 className="text-xl font-bold text-surface-900 mb-6 flex items-center gap-2">
                            <Calendar className="h-5 w-5 text-primary-600" />
                            Preferred Schedule
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Date</label>
                                <input
                                    type="date"
                                    name="date"
                                    value={form.date}
                                    onChange={handleChange}
                                    required
                                    className="input-field"
                                    min={new Date().toISOString().split('T')[0]}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Time</label>
                                <select
                                    name="time"
                                    value={form.time}
                                    onChange={handleChange}
                                    required
                                    className="input-field"
                                >
                                    <option value="">Select Time</option>
                                    <option value="09:00 AM">09:00 AM</option>
                                    <option value="10:00 AM">10:00 AM</option>
                                    <option value="11:00 AM">11:00 AM</option>
                                    <option value="12:00 PM">12:00 PM</option>
                                    <option value="02:00 PM">02:00 PM</option>
                                    <option value="04:00 PM">04:00 PM</option>
                                    <option value="06:00 PM">06:00 PM</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm">
                        <h2 className="text-xl font-bold text-surface-900 mb-6">Additional Notes</h2>
                        <textarea
                            name="notes"
                            value={form.notes}
                            onChange={handleChange}
                            rows={2}
                            placeholder="Any specific instructions? (Optional)"
                            className="input-field"
                        />
                    </div>
                </div>

                {/* Summary Side */}
                <div className="space-y-6">
                    <div className="bg-surface-50 p-6 rounded-2xl border border-surface-200">
                        <h2 className="text-lg font-bold text-surface-900 mb-4">Your Order</h2>
                        <div className="space-y-4 mb-6">
                            {cartItems.map(item => (
                                <div key={item._id} className="flex justify-between text-sm">
                                    <span className="text-surface-600">{item.name}</span>
                                    <span className="font-medium">₹{item.price}</span>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-surface-200 pt-4 space-y-2 text-sm">
                            <div className="flex justify-between text-surface-600">
                                <span>Subtotal</span>
                                <span>₹{subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-surface-600">
                                <span>Taxes</span>
                                <span>₹{tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-surface-600">
                                <span>Platform Fee</span>
                                <span>₹{platformFee.toFixed(2)}</span>
                            </div>
                        </div>

                        <div className="border-t border-surface-200 pt-4 mt-4 flex justify-between font-bold text-xl text-surface-900">
                            <span>Total Amount</span>
                            <span>₹{total.toFixed(2)}</span>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 text-red-600 text-sm">
                            <AlertCircle className="h-5 w-5 flex-shrink-0" />
                            {error}
                        </div>
                    )}

                    <button
                        onClick={handleConfirmBooking}
                        disabled={loading || !form.address || !form.date || !form.time}
                        className="btn-primary w-full py-4 text-lg shadow-lg shadow-primary-500/20"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            'Confirm Booking'
                        )}
                    </button>

                    <p className="text-xs text-center text-surface-400">
                        By confirming, you agree to our Terms of Service.
                    </p>
                </div>
            </div>
        </div>
    );
}
