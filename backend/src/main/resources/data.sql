-- Seed rows only when the table is empty, so restarts do not duplicate sample bookings.
-- Totals match seats * 150.00 (theatre.ticket.unit-price).
INSERT INTO TheatreBookings (CustomerName, MovieName, ShowDate, ShowTime, SeatsBooked, TotalAmount)
SELECT seed.CustomerName, seed.MovieName, seed.ShowDate, seed.ShowTime, seed.SeatsBooked, seed.TotalAmount
FROM (
    SELECT 'Elena Vasquez' AS CustomerName, 'The Grand Budapest Hotel' AS MovieName, DATE('2026-11-13') AS ShowDate, '18:30' AS ShowTime, 2 AS SeatsBooked, 300.00 AS TotalAmount
    UNION ALL
    SELECT 'Arjun Mehta', 'Dune: Part Two', DATE('2026-11-14'), '21:00', 4, 600.00
    UNION ALL
    SELECT 'Priya Nair', 'Oppenheimer', DATE('2026-11-15'), '14:15', 3, 450.00
    UNION ALL
    SELECT 'James Okonkwo', 'La La Land', DATE('2026-11-16'), '19:45', 2, 300.00
    UNION ALL
    SELECT 'Mei Chen', 'Spirited Away', DATE('2026-11-20'), '11:00', 5, 750.00
    UNION ALL
    SELECT 'Sofia Rossi', 'Parasite', DATE('2026-11-21'), '20:30', 1, 150.00
    UNION ALL
    SELECT 'Liam O''Brien', 'Inception', DATE('2026-11-22'), '16:00', 6, 900.00
    UNION ALL
    SELECT 'Hannah Berg', 'The Dark Knight', DATE('2026-12-01'), '18:00', 4, 600.00
    UNION ALL
    SELECT 'Noah Rahman', 'Amelie', DATE('2026-12-05'), '13:30', 3, 450.00
    UNION ALL
    SELECT 'Aisha Khan', 'Whiplash', DATE('2026-12-12'), '22:15', 2, 300.00
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM TheatreBookings);

-- Insert a category only when its code is missing, so restarts do not duplicate or overwrite prices.
INSERT INTO SeatCategories (CategoryCode, DisplayName, Price)
SELECT seed.CategoryCode, seed.DisplayName, seed.Price
FROM (
    SELECT 'SILVER' AS CategoryCode, 'Silver' AS DisplayName, 150.00 AS Price
    UNION ALL
    SELECT 'GOLD', 'Gold', 250.00
    UNION ALL
    SELECT 'PLATINUM', 'Platinum', 350.00
    UNION ALL
    SELECT 'PREMIUM', 'Premium', 450.00
    UNION ALL
    SELECT 'RECLINER', 'Recliner', 600.00
) AS seed
WHERE NOT EXISTS (
    SELECT 1 FROM SeatCategories existing
    WHERE existing.CategoryCode = seed.CategoryCode
);
