package com.loan.commerce.repository;

import com.loan.commerce.domain.LoanHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface LoanHistoryRepository extends JpaRepository<LoanHistory, Long> {

    List<LoanHistory> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    long countByCustomerIdAndIsReadFalse(Long customerId);

    @Modifying
    @Query("UPDATE LoanHistory h SET h.isRead = true WHERE h.customerId = :customerId AND h.isRead = false")
    int markAllAsReadByCustomerId(@Param("customerId") Long customerId);

    @Modifying
    @Query("UPDATE LoanHistory h SET h.isRead = true WHERE h.id = :id AND h.customerId = :customerId")
    int markOneAsRead(@Param("id") Long id, @Param("customerId") Long customerId);
}