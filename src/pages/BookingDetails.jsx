import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingsAPI } from '../services/api';
import StatusTimeline from '../components/StatusTimeline';
import {
    ArrowLeft,
    Calendar,
    Clock,
    MapPin,
    User,
    Phone,
    Mail,
    CreditCard,
    FileText,
    Loader2,
    AlertCircle,
    XCircle,
    CheckCircle2,
} from 'lucide-react';

export default function BookingDetails() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [cancelLoading, setCancelLoading] = useState(false);

    useEffect(() => {
        fetchBooking();
    }, [id]);

    const fetchBooking = async () => {
        try {
            const { data } = await bookingsAPI.getById(id);
            setBooking(data.booking || data);
        } catch (err) {
            setError('Booking not found or you do not have access.');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = async () => {
        if (!window.confirm('Are you sure you want to cancel this booking? This action cannot be undone.')) return;
        setCancelLoading(true);
        try {
            await bookingsAPI.cancel(id);
            fetchBooking();
        } catch {
            setError('Failed to cancel booking.');
        } finally {
            setCancelLoading(false);
        }
    };

    const formatDate = (d) => {
        if (!d) return 'TBD';
        return new Date(d).toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-surface-50 pt-20 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    if (error || !booking) {
        return (
            <div className="min-h-screen bg-surface-50 pt-20">
                <div className="section-container py-16 text-center">
                    <AlertCircle className="h-12 w-12 text-danger-500 mx-auto mb-3" />
                    <h2 className="text-xl font-semibold text-surface-900">Booking Not Found</h2>
                    <p className="text-sm text-surface-500 mt-1">{error}</p>
                    <button onClick={() => navigate(-1)} className="btn-primary mt-6">
                        <ArrowLeft className="h-4 w-4" /> Go Back
                    </button>
                </div>
            </div>
        );
    }

    const canCancel = booking.status === 'pending' || booking.status === 'confirmed';

    return (
        <div className="min-h-screen bg-surface-50 pt-20">
            <div className="section-container py-8">
                {/* Back */}
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-1.5 text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors mb-6"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Header Card */}
                        <div className="card animate-fade-in">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h1 className="text-xl font-bold text-surface-900">
                                        {booking.service?.name || 'Service Booking'}
                                    </h1>
                                    <p className="text-xs text-surface-400 font-mono mt-1">
                                        Booking ID: #{booking._id?.slice(-8).toUpperCase()}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {booking.status === 'completed' && (
                                        <span className="badge-success flex items-center gap-1">
                                            <CheckCircle2 className="h-3 w-3" /> Completed
                                        </span>
                                    )}
                                    {booking.status === 'cancelled' && (
                                        <span className="badge-danger flex items-center gap-1">
                                            <XCircle className="h-3 w-3" /> Cancelled
                                        </span>
                                    )}
                                    {!['completed', 'cancelled'].includes(booking.status) && (
                                        <span className="badge-primary">{booking.status?.replace('_', ' ')}</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Details */}
                        <div className="card animate-fade-in" style={{ animationDelay: '0.1s' }}>
                            <h2 className="text-base font-semibold text-surface-900 mb-4">Booking Details</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 shrink-0">
                                        <Calendar className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-surface-400">Date</p>
                                        <p className="text-sm font-medium text-surface-900">{formatDate(booking.date)}</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 shrink-0">
                                        <Clock className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-surface-400">Time</p>
                                        <p className="text-sm font-medium text-surface-900">{booking.time || 'TBD'}</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3 sm:col-span-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 shrink-0">
                                        <MapPin className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-surface-400">Service Address</p>
                                        <p className="text-sm font-medium text-surface-900">{booking.address || 'Not provided'}</p>
                                    </div>
                                </div>
                                {booking.notes && (
                                    <div className="flex items-start gap-3 sm:col-span-2">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-100 text-surface-500 shrink-0">
                                            <FileText className="h-4 w-4" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-surface-400">Notes</p>
                                            <p className="text-sm text-surface-700">{booking.notes}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Service Info */}
                        {booking.service && (
                            <div className="card animate-fade-in" style={{ animationDelay: '0.15s' }}>
                                <h2 className="text-base font-semibold text-surface-900 mb-4">Service Information</h2>
                                <div className="flex items-start gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary-50 to-primary-100 text-primary-600 text-xl font-bold shrink-0">
                                        {booking.service.name?.charAt(0)}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-surface-900">{booking.service.name}</h3>
                                        <p className="text-sm text-surface-500 mt-0.5">{booking.service.description}</p>
                                        <div className="mt-2 flex items-center gap-3 text-sm">
                                            <span className="badge-neutral">{booking.service.category}</span>
                                            {booking.service.duration && (
                                                <span className="text-surface-400 flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    {booking.service.duration}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Agent / Customer Info */}
                        {(booking.agent || booking.user) && (
                            <div className="card animate-fade-in" style={{ animationDelay: '0.2s' }}>
                                <h2 className="text-base font-semibold text-surface-900 mb-4">
                                    {user?.role === 'agent' ? 'Customer Details' : 'Assigned Professional'}
                                </h2>
                                {(() => {
                                    const person = user?.role === 'agent' ? booking.user : booking.agent;
                                    if (!person) return <p className="text-sm text-surface-400">Not yet assigned</p>;
                                    return (
                                        <div className="flex items-center gap-4">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-lg font-semibold">
                                                {person.name?.charAt(0)?.toUpperCase()}
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="font-medium text-surface-900">{person.name}</p>
                                                {person.email && (
                                                    <p className="text-xs text-surface-400 flex items-center gap-1">
                                                        <Mail className="h-3 w-3" /> {person.email}
                                                    </p>
                                                )}
                                                {person.phone && (
                                                    <p className="text-xs text-surface-400 flex items-center gap-1">
                                                        <Phone className="h-3 w-3" /> {person.phone}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        )}

                        {/* Cancel */}
                        {canCancel && user?.role === 'user' && (
                            <div className="card border-red-100 animate-fade-in" style={{ animationDelay: '0.25s' }}>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div>
                                        <h3 className="text-sm font-semibold text-surface-900">Cancel Booking</h3>
                                        <p className="text-xs text-surface-500 mt-0.5">This action cannot be undone</p>
                                    </div>
                                    <button
                                        onClick={handleCancel}
                                        disabled={cancelLoading}
                                        className="btn-danger text-sm"
                                    >
                                        {cancelLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Cancelling...</> : <><XCircle className="h-4 w-4" /> Cancel Booking</>}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Payment */}
                        <div className="card animate-fade-in" style={{ animationDelay: '0.1s' }}>
                            <h2 className="text-base font-semibold text-surface-900 mb-4 flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-surface-400" />
                                Payment Summary
                            </h2>
                            <div className="space-y-2.5">
                                <div className="flex justify-between text-sm">
                                    <span className="text-surface-500">Service charge</span>
                                    <span className="text-surface-900 font-medium">₹{booking.service?.price || booking.totalAmount || 0}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-surface-500">Platform fee</span>
                                    <span className="text-surface-900 font-medium">₹0</span>
                                </div>
                                <div className="border-t border-surface-100 pt-2.5 flex justify-between text-sm">
                                    <span className="font-semibold text-surface-900">Total</span>
                                    <span className="font-bold text-lg text-primary-600">₹{booking.totalAmount || booking.service?.price || 0}</span>
                                </div>
                            </div>
                        </div>

                        {/* Status Timeline */}
                        <div className="card animate-fade-in" style={{ animationDelay: '0.2s' }}>
                            <h2 className="text-base font-semibold text-surface-900 mb-4">Booking Progress</h2>
                            <StatusTimeline currentStatus={booking.status} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
