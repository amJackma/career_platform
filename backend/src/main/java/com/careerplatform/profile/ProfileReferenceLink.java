package com.careerplatform.profile;

import java.util.UUID;

import com.careerplatform.reference.Reference;

import jakarta.persistence.*;

@Entity @Table(name = "profile_references")
public class ProfileReferenceLink {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reference_id", nullable = false) private Reference reference;
    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public Reference getReference() { return reference; }
    public void setReference(Reference reference) { this.reference = reference; }
}
