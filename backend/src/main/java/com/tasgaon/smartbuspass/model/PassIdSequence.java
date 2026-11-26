package com.tasgaon.smartbuspass.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;

@Entity
@Table(name = "pass_id_sequence")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PassIdSequence {

    @Id
    @Column(name = "sequence_year")
    private Integer sequenceYear;

    @Column(name = "last_sequence", nullable = false)
    private Long lastSequence;
}
