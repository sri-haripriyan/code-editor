package com.project.editor.room.repository;

import com.project.editor.auth.entity.User;
import com.project.editor.room.entity.MemberStatus;
import com.project.editor.room.entity.Room;
import com.project.editor.room.entity.RoomMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoomMemberRepository extends JpaRepository<RoomMember, Long> {

    Optional<RoomMember> findByRoomAndUser(Room room, User user);

    Optional<RoomMember> findByRoomUuidAndUserUuid(String roomUuid, String userUuid);

    Optional<RoomMember> findByRoomRoomCodeAndUserUuid(String roomCode, String userUuid);

    long countByRoomAndStatus(Room room, MemberStatus status);

    List<RoomMember> findByRoomAndStatus(Room room, MemberStatus status);

    boolean existsByRoomAndUserAndStatus(Room room, User user, MemberStatus status);
}
