package com.example.theatre.mapper;

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.TheatreBooking;
import org.springframework.stereotype.Component;

import java.util.List;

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
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setBookingId(entity.getBookingId());
        dto.setCustomerName(entity.getCustomerName());
        dto.setMovieName(entity.getMovieName());
        dto.setShowDate(entity.getShowDate());
        dto.setShowTime(entity.getShowTime());
        dto.setSeatsBooked(entity.getSeatsBooked());
        dto.setTotalAmount(entity.getTotalAmount());
        return dto;
    }

    public List<TheatreBookingDTO> toDtoList(List<TheatreBooking> entities) {
        return entities.stream().map(this::toDto).toList();
    }

    private void copyMutableFields(TheatreBooking entity, TheatreBookingDTO dto) {
        entity.setCustomerName(dto.getCustomerName());
        entity.setMovieName(dto.getMovieName());
        entity.setShowDate(dto.getShowDate());
        entity.setShowTime(dto.getShowTime());
        entity.setSeatsBooked(dto.getSeatsBooked());
    }
}
