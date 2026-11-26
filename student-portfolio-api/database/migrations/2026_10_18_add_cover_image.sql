-- Run once in phpMyAdmin against the student_portfolio database.
ALTER TABLE students
  ADD COLUMN cover_image VARCHAR(500) NULL AFTER profile_image;
