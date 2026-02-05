import BookingWidget from '../components/BookingWidget';

export default function Booking() {
    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">Zarezerwuj wizytę</h1>
                    <p className="text-lg text-gray-600">
                        Wybierz usługę i termin, który Ci odpowiada. Płatność online zapewnia szybką
                        i bezpieczną rezerwację.
                    </p>
                </div>

                <BookingWidget />
            </div>
        </div>
    );
}
