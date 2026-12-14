# FitCoach SQLite Database Schema & Records
**Reference for Thesis/Report Figure 4.16**

================================================================================
  FITCOACH SQLITE DATABASE INSPECTION -- FIGURE 4.16 DATASET
================================================================================

### 1. Database Tables Overview

| Table Name      | Total Records | Key Columns                |
|-----------------|---------------|----------------------------|
| chat_messages   | 5             | id, client_id, sender_t... |
| client_profiles | 3             | id, user_id, target_cal... |
| daily_activity  | 3             | id, client_id, log_date... |
| daily_logs      | 6             | id, client_id, workout_... |
| food_logs       | 5             | id, client_id, food_nam... |
| users           | 4             | id, email, password_has... |
| workout_plans   | 8             | id, trainer_id, client_... |

================================================================================
 TABLE: USERS - User Credentials & Roles
================================================================================

### Schema: `users`

| CID | Column Name         | Data Type | Constraints           |
|-----|---------------------|-----------|-----------------------|
| 0   | id                  | CHAR(32)  | PRIMARY KEY, NOT NULL |
| 1   | email               | VARCHAR   | NOT NULL              |
| 2   | password_hash       | VARCHAR   | NOT NULL              |
| 3   | role                | VARCHAR   | NOT NULL              |
| 4   | assigned_trainer_id | CHAR(32)  | NONE                  |
| 5   | created_at          | DATETIME  | NONE                  |

### Records in `users` (Total: 4)

| id              | email                      | password_hash  | role    | assigned_trainer_id | created_at                 |
|-----------------|----------------------------|----------------|---------|---------------------|----------------------------|
| b4b00a93...2924 | alice@gym.com              | $2b$12$...hash | CLIENT  | 4bfed25a...a450     | 2026-09-24 19:25:41.780219 |
| ffdaf719...7ea2 | daddyofficial29@gmail.com  | $2b$12$...hash | CLIENT  | 4bfed25a...a450     | 2026-09-30 04:26:54.522913 |
| 4bfed25a...a450 | harshitrajput8461@gmail... | $2b$12$...hash | TRAINER | NULL                | 2026-09-30 04:30:21.477046 |
| 12c6d70a...5efa | test2@test.com             | $2b$12$...hash | CLIENT  | 4bfed25a...a450     | 2026-10-08 09:52:25.460704 |

================================================================================
 TABLE: FOOD_LOGS - Food & Nutrition Logs (Calories, Protein, Carbs, Fat)
================================================================================

### Schema: `food_logs`

| CID | Column Name | Data Type | Constraints           |
|-----|-------------|-----------|-----------------------|
| 0   | id          | CHAR(32)  | PRIMARY KEY, NOT NULL |
| 1   | client_id   | CHAR(32)  | NOT NULL              |
| 2   | food_name   | VARCHAR   | NOT NULL              |
| 3   | calories    | INTEGER   | NOT NULL              |
| 4   | protein_g   | FLOAT     | NOT NULL              |
| 5   | logged_at   | DATETIME  | NONE                  |
| 6   | carbs_g     | FLOAT     | DEFAULT 0.0           |
| 7   | fat_g       | FLOAT     | DEFAULT 0.0           |

### Records in `food_logs` (Total: 5)

| id              | client_id       | food_name    | calories | protein_g | logged_at                  | carbs_g | fat_g |
|-----------------|-----------------|--------------|----------|-----------|----------------------------|---------|-------|
| 4ab3064e...2410 | ffdaf719...7ea2 | egg          | 403      | 33.8      | 2026-10-05 05:12:54.963286 | 2.9     | 28.6  |
| c7a234d1...65eb | ffdaf719...7ea2 | tea          | 82       | 2.7       | 2026-10-05 05:40:03.069374 | 11.2    | 3.0   |
| de49e119...ee9a | ffdaf719...7ea2 | whole egg    | 403      | 33.8      | 2026-10-05 05:40:03.069374 | 2.9     | 28.6  |
| 1ee87c4c...9480 | ffdaf719...7ea2 | Whey Protein | 220      | 45.0      | 2026-10-08 04:26:58.315710 | 6.0     | 3.0   |
| ef4ea02e...9dde | ffdaf719...7ea2 | Milk         | 150      | 10.0      | 2026-10-08 04:26:58.315710 | 14.0    | 5.0   |

================================================================================
 TABLE: DAILY_ACTIVITY - Daily Activity Tracking (Steps & Hydration)
================================================================================

### Schema: `daily_activity`

| CID | Column Name  | Data Type | Constraints           |
|-----|--------------|-----------|-----------------------|
| 0   | id           | CHAR(36)  | PRIMARY KEY, NOT NULL |
| 1   | client_id    | CHAR(36)  | NOT NULL              |
| 2   | log_date     | DATE      | NOT NULL              |
| 3   | steps        | INTEGER   | NONE                  |
| 4   | water_liters | FLOAT     | NONE                  |
| 5   | updated_at   | VARCHAR   | NOT NULL              |

### Records in `daily_activity` (Total: 3)

| id              | client_id       | log_date   | steps | water_liters | updated_at                 |
|-----------------|-----------------|------------|-------|--------------|----------------------------|
| 851a4ad5...54a7 | 12c6d70a...5efa | 2026-10-08 | 5000  | 2.5          | 2026-10-08T09:54:21.840275 |
| c232665d...520b | ffdaf719...7ea2 | 2026-10-08 | 5     | 2.0          | 2026-10-08T09:56:05.253498 |
| 564d23bd...65e2 | ffdaf719...7ea2 | 2026-10-17 | 10500 | 2.5          | 2026-10-17T11:07:00.219993 |

================================================================================
 TABLE: DAILY_LOGS - Workout Set Logs (Exercise, Weight, Reps, RPE)
================================================================================

### Schema: `daily_logs`

| CID | Column Name     | Data Type | Constraints           |
|-----|-----------------|-----------|-----------------------|
| 0   | id              | CHAR(32)  | PRIMARY KEY, NOT NULL |
| 1   | client_id       | CHAR(32)  | NONE                  |
| 2   | workout_plan_id | CHAR(32)  | NONE                  |
| 3   | exercise_name   | VARCHAR   | NONE                  |
| 4   | set_number      | INTEGER   | NONE                  |
| 5   | weight_kg       | FLOAT     | NONE                  |
| 6   | reps            | INTEGER   | NONE                  |
| 7   | rpe             | FLOAT     | NONE                  |
| 8   | logged_at       | DATETIME  | NONE                  |
| 9   | notes           | VARCHAR   | NONE                  |

### Records in `daily_logs` (Total: 6)

| id              | client_id       | workout_plan_id | exercise_name          | set_number | weight_kg | reps | rpe  | logged_at                  | notes |
|-----------------|-----------------|-----------------|------------------------|------------|-----------|------|------|----------------------------|-------|
| e351d197...fe3d | b4b00a93...2924 | NULL            | Bench Press            | 1          | 80.0      | 8    | 7.0  | 2026-09-24 19:25:42.386365 | NULL  |
| 1ca5491f...e7a4 | ffdaf719...7ea2 | NULL            | Barbell Overhead Press | 1          | NULL      | NULL | NULL | 2026-09-30 05:27:41.099965 | NULL  |
| 0297f3eb...f4ec | ffdaf719...7ea2 | NULL            | Rear Delt Fly          | 1          | NULL      | NULL | NULL | 2026-09-30 05:27:45.601487 | NULL  |
| c5455e2b...a699 | ffdaf719...7ea2 | NULL            | Rear Delt Fly          | 2          | NULL      | NULL | NULL | 2026-09-30 05:27:49.643037 | NULL  |
| d5e1c331...5b9f | ffdaf719...7ea2 | NULL            | Barbell Overhead Press | 2          | NULL      | NULL | NULL | 2026-09-30 05:30:55.107311 | NULL  |
| 0c32c701...bf78 | ffdaf719...7ea2 | NULL            | Rear Delt Fly          | 3          | NULL      | NULL | NULL | 2026-09-30 05:31:00.322898 | NULL  |