package com.jobportal.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Job {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(length = 120)
    private String title;

    @NotBlank
    @Column(length = 120)
    private String company;

    @NotBlank
    @Column(length = 80)
    private String location;

    @NotBlank
    @Column(length = 40)
    private String type;

    @NotBlank
    @Column(length = 80)
    private String category;

    @PositiveOrZero
    private Integer salaryMin;

    @PositiveOrZero
    private Integer salaryMax;

    @NotBlank
    @Column(length = 80)
    private String experience;

    @NotBlank
    @Column(length = 1000)
    private String description;

    @Email
    @Column(length = 140)
    private String recruiterEmail;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "job_skills", joinColumns = @JoinColumn(name = "job_id"))
    @Column(name = "skill", length = 80)
    private List<String> skills = new ArrayList<>();

    private LocalDate postedDate;
    private boolean active = true;

    public Job() {
    }

    public Job(Long id, String title, String company, String location, String type, String category,
               Integer salaryMin, Integer salaryMax, String experience, String description,
               List<String> skills, LocalDate postedDate) {
        this.id = id;
        this.title = title;
        this.company = company;
        this.location = location;
        this.type = type;
        this.category = category;
        this.salaryMin = salaryMin;
        this.salaryMax = salaryMax;
        this.experience = experience;
        this.description = description;
        this.skills = skills == null ? new ArrayList<>() : skills;
        this.postedDate = postedDate;
    }

    public Job(Long id, String title, String company, String location, String type, String category,
               Integer salaryMin, Integer salaryMax, String experience, String description,
               List<String> skills, LocalDate postedDate, String recruiterEmail) {
        this(id, title, company, location, type, category, salaryMin, salaryMax, experience, description, skills, postedDate);
        this.recruiterEmail = recruiterEmail;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCompany() {
        return company;
    }

    public void setCompany(String company) {
        this.company = company;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Integer getSalaryMin() {
        return salaryMin;
    }

    public void setSalaryMin(Integer salaryMin) {
        this.salaryMin = salaryMin;
    }

    public Integer getSalaryMax() {
        return salaryMax;
    }

    public void setSalaryMax(Integer salaryMax) {
        this.salaryMax = salaryMax;
    }

    public String getExperience() {
        return experience;
    }

    public void setExperience(String experience) {
        this.experience = experience;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getRecruiterEmail() {
        return recruiterEmail;
    }

    public void setRecruiterEmail(String recruiterEmail) {
        this.recruiterEmail = recruiterEmail;
    }

    public List<String> getSkills() {
        return skills;
    }

    public void setSkills(List<String> skills) {
        this.skills = skills;
    }

    public LocalDate getPostedDate() {
        return postedDate;
    }

    public void setPostedDate(LocalDate postedDate) {
        this.postedDate = postedDate;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
