package com.example.theatre.mapper;

import com.example.theatre.dto.BookedSeatDTO;
import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.BookingSeat;
import com.example.theatre.entity.TheatreBooking;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@Component
public class TheatreBookingMapper {

    public TheatreBooking toEntity(TheatreBookingDTO dto) {
        TheatreBooking entity = new TheatreBooking();
        copyMutableFields(entity, dto);
        return entity;
    }

    public void updateEntity(TheatreBooking entity, TheatreBookingDTO dto) {
        copyMutableFields(entity, dto);
    }

    public TheatreBookingDTO toDto(TheatreBooking entity) {
        return toDto(entity, Collections.emptyList());
    }

    public TheatreBookingDTO toDto(TheatreBooking entity, List<BookingSeat> bookingSeats) {
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setBookingId(entity.getBookingId());
        dto.setCustomerName(entity.getCustomerName());
        dto.setMovieName(entity.getMovieName());
        dto.setShowDate(entity.getShowDate());
        dto.setShowTime(entity.getShowTime());
        dto.setSeatsBooked(entity.getSeatsBooked());
        dto.setTotalAmount(entity.getTotalAmount());

        List<BookingSeat> safeSeats = bookingSeats == null ? Collections.emptyList() : bookingSeats;
        dto.setSeatCodes(safeSeats.stream().map(BookingSeat::getSeatCode).toList());
        dto.setSeats(safeSeats.stream()
                .map(seat -> new BookedSeatDTO(seat.getSeatCode(), seat.getCategory(), seat.getUnitPrice()))
                .toList());
        return dto;
    }

    public List<TheatreBookingDTO> toDtoList(List<TheatreBooking> entities) {
        return entities.stream().map(this::toDto).toList();
    }

    public List<TheatreBookingDTO> toDtoList(List<TheatreBooking> entities,
                                             Map<Integer, List<BookingSeat>> seatsByBookingId) {
        return entities.stream()
                .map(entity -> toDto(entity, seatsByBookingId.getOrDefault(entity.getBookingId(), Collections.emptyList())))
                .toList();
    }

    private void copyMutableFields(TheatreBooking entity, TheatreBookingDTO dto) {
        entity.setCustomerName(dto.getCustomerName() == null ? null : dto.getCustomerName().trim());
        entity.setMovieName(dto.getMovieName() == null ? null : dto.getMovieName().trim());
        entity.setShowDate(dto.getShowDate());
        entity.setShowTime(dto.getShowTime() == null ? null : dto.getShowTime().trim());
    }
}
