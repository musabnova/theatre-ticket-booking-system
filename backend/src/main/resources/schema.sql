CREATE TABLE IF NOT EXISTS TheatreBookings (
    BookingID INT NOT NULL AUTO_INCREMENT,
    CustomerName VARCHAR(100) NOT NULL,
    MovieName VARCHAR(100) NOT NULL,
    ShowDate DATE NOT NULL,
    ShowTime VARCHAR(20) NOT NULL,
    SeatsBooked INT NOT NULL,
    TotalAmount DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (BookingID)
);

CREATE TABLE IF NOT EXISTS SeatCategories (
    CategoryCode VARCHAR(20) NOT NULL,
    DisplayName VARCHAR(50) NOT NULL,
    Price DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (CategoryCode)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BookingSeats (
    BookingSeatID INT NOT NULL AUTO_INCREMENT,
    BookingID INT NOT NULL,
    MovieName VARCHAR(100) NOT NULL,
    ShowDate DATE NOT NULL,
    ShowTime VARCHAR(20) NOT NULL,
    SeatCode VARCHAR(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
    Category VARCHAR(20) NOT NULL,
    UnitPrice DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (BookingSeatID),
    UNIQUE KEY uk_show_seat (MovieName, ShowDate, ShowTime, SeatCode),
    CONSTRAINT fk_booking_seats_booking
        FOREIGN KEY (BookingID) REFERENCES TheatreBookings (BookingID)
        ON DELETE CASCADE,
    CONSTRAINT fk_booking_seats_category
        FOREIGN KEY (Category)
        REFERENCES SeatCategories (CategoryCode)
        ON DELETE RESTRICT
) ENGINE=InnoDB;
