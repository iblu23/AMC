import { useState, useEffect } from 'react';
import { adminApi, type Booking } from '../../services/adminApi';
import { Calendar, Clock, User, Phone, Mail, Check, X, AlertCircle } from 'lucide-react';

export default function BookingManager() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    loadBookings();
  }, [filter]);

  const loadBookings = async () => {
    try {
      const params: { status?: string } = {};
      if (filter !== 'all') {
        params.status = filter;
      }
      const response = await adminApi.getBookings(params);
      setBookings(response.data || []);
    } catch (error) {
      console.error('Failed to load bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await adminApi.updateBookingStatus(id, status);
      loadBookings();
      setSelectedBooking(null);
    } catch (error) {
      console.error('Failed to update booking:', error);
      alert('Nie udało się zaktualizować rezerwacji');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'confirmed': return 'bg-blue-100 text-blue-700';
      case 'completed': return 'bg-green-100 text-green-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      case 'no-show': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Oczekująca';
      case 'confirmed': return 'Potwierdzona';
      case 'completed': return 'Zakończona';
      case 'cancelled': return 'Anulowana';
      case 'no-show': return 'Nieobecność';
      default: return status;
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-700';
      case 'unpaid': return 'bg-red-100 text-red-700';
      case 'refunded': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div></div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Rezerwacje</h2>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg transition-colors ${filter === status ? 'bg-purple-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
          >
            {status === 'all' ? 'Wszystkie' : getStatusLabel(status)}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rezerwacja</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Klient</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usługa</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data i godzina</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Płatność</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kwota</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {bookings.map((booking) => (
              <tr
                key={booking.id}
                onClick={() => setSelectedBooking(booking)}
                className="hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <td className="px-4 py-3">
                  <span className="font-mono text-sm text-purple-600">{booking.booking_reference}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="text-sm font-medium text-gray-900">{booking.customer_name}</div>
                  <div className="text-xs text-gray-500">{booking.customer_email}</div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">{booking.service_name || 'Bezpłatna konsultacja'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar size={14} className="text-gray-400" />
                    {new Date(booking.booking_date).toLocaleDateString('pl-PL')}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock size={14} className="text-gray-400" />
                    {booking.booking_time}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                    {getStatusLabel(booking.status)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 text-xs rounded-full ${getPaymentStatusColor(booking.payment_status)}`}>
                    {booking.payment_status === 'paid' ? 'Opłacona' : booking.payment_status === 'refunded' ? 'Zwrócona' : 'Nieopłacona'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">
                  {booking.amount.toFixed(2)} PLN
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {bookings.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            <p>Brak rezerwacji</p>
          </div>
        )}
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedBooking(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold">Szczegóły rezerwacji</h3>
                <p className="text-sm text-purple-600 font-mono">{selectedBooking.booking_reference}</p>
              </div>
              <button onClick={() => setSelectedBooking(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-1">Usługa</p>
                  <p className="font-medium">{selectedBooking.service_name || 'Bezpłatna konsultacja'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-1">Kwota</p>
                  <p className="font-medium">{selectedBooking.amount.toFixed(2)} PLN</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-1">Data</p>
                  <p className="font-medium flex items-center gap-2">
                    <Calendar size={16} className="text-gray-400" />
                    {new Date(selectedBooking.booking_date).toLocaleDateString('pl-PL')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-1">Godzina</p>
                  <p className="font-medium flex items-center gap-2">
                    <Clock size={16} className="text-gray-400" />
                    {selectedBooking.booking_time} ({selectedBooking.duration_minutes} min)
                  </p>
                </div>
              </div>

              <hr />

              <div>
                <p className="text-xs text-gray-500 uppercase mb-2">Dane klienta</p>
                <div className="space-y-2">
                  <p className="flex items-center gap-2">
                    <User size={16} className="text-gray-400" />
                    {selectedBooking.customer_name}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail size={16} className="text-gray-400" />
                    {selectedBooking.customer_email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone size={16} className="text-gray-400" />
                    {selectedBooking.customer_phone}
                  </p>
                </div>
              </div>

              {selectedBooking.notes && (
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-1">Notatki</p>
                  <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedBooking.notes}</p>
                </div>
              )}

              <hr />

              <div>
                <p className="text-xs text-gray-500 uppercase mb-2">Zmień status</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleStatusChange(selectedBooking.id, 'confirmed')}
                    className="flex items-center gap-1 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                  >
                    <Check size={16} /> Potwierdź
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedBooking.id, 'completed')}
                    className="flex items-center gap-1 px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <Check size={16} /> Zakończ
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedBooking.id, 'cancelled')}
                    className="flex items-center gap-1 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                  >
                    <X size={16} /> Anuluj
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedBooking.id, 'no-show')}
                    className="flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <AlertCircle size={16} /> Nieobecność
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
