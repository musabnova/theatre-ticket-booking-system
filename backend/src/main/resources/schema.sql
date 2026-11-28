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
