namespace Clean.Core.DTO
{
    // A booking that has NOT been made: only checked. The customer confirms it with a button, and the real booking
    // (POST api/bookings) checks everything again.
    public record BookingDraftDTO(
        int CleanerId,
        string CleanerName,
        string Date,          // yyyy-MM-dd
        string Start,         // HH:mm
        string End,           // HH:mm
        double Hours,
        int PricePerHour,
        double TotalPrice,
        double DistanceKm);
}
