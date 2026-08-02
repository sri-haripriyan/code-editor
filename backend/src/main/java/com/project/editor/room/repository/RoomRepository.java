package com.project.editor.room.repository;

import com.project.editor.auth.entity.User;
import com.project.editor.room.entity.Room;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByUuid(String uuid);

    Optional<Room> findByRoomCode(String roomCode);

    boolean existsByRoomCode(String roomCode);

    @Query("SELECT r FROM Room r WHERE r.createdBy = :user AND (CAST(:search AS string) IS NULL OR LOWER(r.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))")
    Page<Room> findOwnedRooms(@Param("user") User user, @Param("search") String search, Pageable pageable);

    @Query("SELECT r FROM Room r JOIN RoomMember rm ON rm.room = r WHERE rm.user = :user AND rm.status = 'ACTIVE' AND rm.role <> 'OWNER' AND (CAST(:search AS string) IS NULL OR LOWER(r.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))")
    Page<Room> findJoinedRooms(@Param("user") User user, @Param("search") String search, Pageable pageable);
}
