using Clean.Core.Entities;
using Clean.Core.Models;
using Clean.Core.Services;
using CleanAPI.Mcp;
using ModelContextProtocol;
using System.Security.Claims;
using System.Text.Json;

namespace CleanerTest
{
    public class CleanerToolsTests
    {
        [Fact]
        public void ParseWhen_reads_a_date_and_a_24_hour_time()
        {
            var (date, start) = CleanerTools.ParseWhen("2026-11-25", "09:30");

            Assert.Equal(new DateOnly(2026, 11, 25), date);
            Assert.Equal(new TimeOnly(9, 30), start);
        }

        [Theory]
        [InlineData("אתמול", "09:00")]
        [InlineData("tomorrow", "09:00")]
        [InlineData("25/11/2026", "09:00")]
        [InlineData("2026-13-40", "09:00")]
        [InlineData("", "09:00")]
        public void ParseWhen_rejects_a_date_that_is_not_yyyy_MM_dd_with_a_message_naming_the_format(string date, string start)
        {
            var error = Assert.Throws<McpException>(() => CleanerTools.ParseWhen(date, start));

            Assert.Contains("yyyy-MM-dd", error.Message);
        }

        [Theory]
        [InlineData("9am")]
        [InlineData("25:00")]
        [InlineData("9:30 PM")]
        [InlineData("")]
        public void ParseWhen_rejects_a_time_that_is_not_HH_mm_with_a_message_naming_the_format(string start)
        {
            var error = Assert.Throws<McpException>(() => CleanerTools.ParseWhen("2026-11-25", start));

            Assert.Contains("HH:mm", error.Message);
        }

        // ---- create_booking_draft ----

        private sealed class FakeSearch : ICleanerSearchService
        {
            private readonly Func<List<CleanerMatch>> _result;

            public int Calls { get; private set; }

            public FakeSearch(Func<List<CleanerMatch>> result) => _result = result;

            public Task<List<CleanerMatch>> SearchAsync(
                Customers customer, DateOnly date, TimeOnly start, double hours, int? maxPricePerHour)
            {
                Calls++;
                return Task.FromResult(_result());
            }
        }

        // Only the lookup by user is used by the tools; the rest of the interface is not needed here.
        private sealed class FakeCustomers : ICustomerService
        {
            private readonly Customers? _customer;

            public FakeCustomers(Customers? customer) => _customer = customer;

            public Task<Customers?> GetCustomerByUserIdAsync(int userId) => Task.FromResult(_customer);

            public Task<List<Customers>> GetAllCustomersAsync() => throw new NotSupportedException();
            public Task<Customers?> GetCustomerByIdAsync(int id) => throw new NotSupportedException();
            public Task<Customers?> GetCustomerByIdOfCustomerAsync(int idOfCustomer) => throw new NotSupportedException();
            public Task ApplyLocationAsync(Customers customer) => throw new NotSupportedException();
            public Task AddCustomerAsync(Customers newCustomer) => throw new NotSupportedException();
            public Task UpdateCustomerAsync(Customers newCustomer) => throw new NotSupportedException();
            public Task DeleteCustomerAsync(int id) => throw new NotSupportedException();
            public Task SaveAsync() => throw new NotSupportedException();
        }

        private static ClaimsPrincipal LoggedIn() =>
            new(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, "7") }, "test"));

        private static CleanerMatch Match(int cleanerId) => new(
            new Cleaners { Id = cleanerId, FirstName = "דנה", LastName = "כהן", PricePerHour = 60 },
            DistanceKm: 1.5, Score: 80, TotalPrice: 180);

        private static CleanerTools Tools(FakeSearch search, Customers? customer = null) =>
            new(search, new FakeCustomers(customer ?? new Customers { Id = 1 }), mapper: null!);

        [Fact]
        public async Task CreateBookingDraft_returns_the_checked_details_for_the_chosen_cleaner()
        {
            var tools = Tools(new FakeSearch(() => new List<CleanerMatch> { Match(33), Match(34) }));

            var json = await tools.CreateBookingDraft(LoggedIn(), 34, "2026-11-29", "09:00", 3);

            using var doc = JsonDocument.Parse(json);
            var draft = doc.RootElement;
            Assert.Equal(34, draft.GetProperty("cleanerId").GetInt32());
            Assert.Equal("דנה כהן", draft.GetProperty("cleanerName").GetString());
            Assert.Equal("2026-11-29", draft.GetProperty("date").GetString());
            Assert.Equal("09:00", draft.GetProperty("start").GetString());
            Assert.Equal("12:00", draft.GetProperty("end").GetString());
            Assert.Equal(3, draft.GetProperty("hours").GetDouble());
            Assert.Equal(60, draft.GetProperty("pricePerHour").GetInt32());
            Assert.Equal(180, draft.GetProperty("totalPrice").GetDouble());
            Assert.Equal(1.5, draft.GetProperty("distanceKm").GetDouble());
        }

        [Fact]
        public async Task CreateBookingDraft_computes_an_end_time_for_fractional_hours()
        {
            var tools = Tools(new FakeSearch(() => new List<CleanerMatch> { Match(34) }));

            var json = await tools.CreateBookingDraft(LoggedIn(), 34, "2026-11-29", "09:30", 2.5);

            using var doc = JsonDocument.Parse(json);
            Assert.Equal("12:00", doc.RootElement.GetProperty("end").GetString());
        }

        [Fact]
        public async Task CreateBookingDraft_refuses_a_cleaner_who_is_not_in_the_results_for_that_time()
        {
            var tools = Tools(new FakeSearch(() => new List<CleanerMatch> { Match(33) }));

            var error = await Assert.ThrowsAsync<McpException>(
                () => tools.CreateBookingDraft(LoggedIn(), 999, "2026-11-29", "09:00", 3));

            Assert.Contains("not available", error.Message);
        }

        [Fact]
        public async Task CreateBookingDraft_passes_the_search_rules_to_the_model_as_the_message()
        {
            var search = new FakeSearch(() => throw new ArgumentException("אי אפשר להזמין לזמן שכבר עבר."));
            var tools = Tools(search);

            var error = await Assert.ThrowsAsync<McpException>(
                () => tools.CreateBookingDraft(LoggedIn(), 34, "2026-11-20", "09:00", 3));

            Assert.Equal("אי אפשר להזמין לזמן שכבר עבר.", error.Message);
        }

        [Fact]
        public async Task CreateBookingDraft_rejects_a_caller_who_is_not_a_customer()
        {
            var search = new FakeSearch(() => new List<CleanerMatch> { Match(34) });
            var tools = new CleanerTools(search, new FakeCustomers(null), mapper: null!);

            await Assert.ThrowsAsync<McpException>(() => tools.CreateBookingDraft(LoggedIn(), 34, "2026-11-29", "09:00", 3));

            Assert.Equal(0, search.Calls);
        }

        [Fact]
        public async Task CreateBookingDraft_rejects_a_date_the_model_wrote_in_the_wrong_format()
        {
            var tools = Tools(new FakeSearch(() => new List<CleanerMatch> { Match(34) }));

            var error = await Assert.ThrowsAsync<McpException>(
                () => tools.CreateBookingDraft(LoggedIn(), 34, "ראשון", "09:00", 3));

            Assert.Contains("yyyy-MM-dd", error.Message);
        }
    }
}
