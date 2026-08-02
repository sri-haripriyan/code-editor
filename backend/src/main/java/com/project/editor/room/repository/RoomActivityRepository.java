package com.project.editor.room.repository;

import com.project.editor.room.entity.Room;
import com.project.editor.room.entity.RoomActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RoomActivityRepository extends JpaRepository<RoomActivity, Long> {

    List<RoomActivity> findByRoomOrderByTimestampDesc(Room room);

    List<RoomActivity> findByRoomUuidOrderByTimestampDesc(String roomUuid);
}
