/**
 * Deterministic 2027 sample dataset for Demo Mode.
 * Covers Jan–Mar 2027 across Weights, Cardio, and Supplemental tabs.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  function createDemoData() {
    const weights = [
      // Squat progression (Me)
      { date: '2027-01-04', person: 'Me', exercise: 'Squat', weight: 185, sets: 4, reps: 6, notes: 'Felt solid, deep reps' },
      { date: '2027-01-11', person: 'Me', exercise: 'Squat', weight: 195, sets: 4, reps: 6, notes: 'Smooth bar speed' },
      { date: '2027-01-18', person: 'Me', exercise: 'Squat', weight: 205, sets: 4, reps: 5, notes: 'Belt on top 2 sets' },
      { date: '2027-01-25', person: 'Me', exercise: 'Squat', weight: 205, sets: 4, reps: 6, notes: 'Added 1 rep per set' },
      { date: '2027-02-01', person: 'Me', exercise: 'Squat', weight: 215, sets: 4, reps: 5, notes: 'Strong drive out of hole' },
      { date: '2027-02-08', person: 'Me', exercise: 'Squat', weight: 220, sets: 3, reps: 5, notes: 'Legs slightly tired from long run' },
      { date: '2027-02-15', person: 'Me', exercise: 'Squat', weight: 225, sets: 3, reps: 5, notes: 'Two plates clean!' },
      { date: '2027-02-22', person: 'Me', exercise: 'Squat', weight: 230, sets: 3, reps: 5, notes: 'New 5RM PR' },
      { date: '2027-03-01', person: 'Me', exercise: 'Squat', weight: 235, sets: 3, reps: 4, notes: 'Heavy single-block peak' },

      // Bench Press progression (Me)
      { date: '2027-01-06', person: 'Me', exercise: 'Bench Press', weight: 155, sets: 4, reps: 6, notes: 'Paused first rep' },
      { date: '2027-01-13', person: 'Me', exercise: 'Bench Press', weight: 160, sets: 4, reps: 6, notes: 'Controlled tempo' },
      { date: '2027-01-20', person: 'Me', exercise: 'Bench Press', weight: 165, sets: 4, reps: 5, notes: 'Good shoulder stability' },
      { date: '2027-01-27', person: 'Me', exercise: 'Bench Press', weight: 170, sets: 3, reps: 5, notes: 'Clean lockout' },
      { date: '2027-02-03', person: 'Me', exercise: 'Bench Press', weight: 175, sets: 3, reps: 5, notes: 'RPE 8' },
      { date: '2027-02-10', person: 'Me', exercise: 'Bench Press', weight: 180, sets: 3, reps: 4, notes: 'Spotter on last set' },
      { date: '2027-02-17', person: 'Me', exercise: 'Bench Press', weight: 185, sets: 3, reps: 4, notes: 'Big milestone!' },
      { date: '2027-02-24', person: 'Me', exercise: 'Bench Press', weight: 185, sets: 3, reps: 5, notes: 'All 5 reps clean' },
      { date: '2027-03-03', person: 'Me', exercise: 'Bench Press', weight: 190, sets: 3, reps: 4, notes: 'Strongest bench yet' },

      // Deadlift progression (Me)
      { date: '2027-01-08', person: 'Me', exercise: 'Deadlift', weight: 245, sets: 3, reps: 5, notes: 'Double overhand warmups' },
      { date: '2027-01-22', person: 'Me', exercise: 'Deadlift', weight: 265, sets: 3, reps: 5, notes: 'Crisp pulls' },
      { date: '2027-02-05', person: 'Me', exercise: 'Deadlift', weight: 275, sets: 3, reps: 5, notes: 'Mixed grip on top sets' },
      { date: '2027-02-19', person: 'Me', exercise: 'Deadlift', weight: 285, sets: 3, reps: 4, notes: 'Fast off floor' },
      { date: '2027-03-05', person: 'Me', exercise: 'Deadlift', weight: 295, sets: 3, reps: 3, notes: 'Almost 300!' },

      // Overhead Press (Me)
      { date: '2027-01-13', person: 'Me', exercise: 'Overhead Press', weight: 95, sets: 3, reps: 8, notes: 'Strict press' },
      { date: '2027-01-27', person: 'Me', exercise: 'Overhead Press', weight: 100, sets: 3, reps: 8, notes: 'Tight core' },
      { date: '2027-02-10', person: 'Me', exercise: 'Overhead Press', weight: 105, sets: 3, reps: 6, notes: 'Good rhythm' },
      { date: '2027-02-24', person: 'Me', exercise: 'Overhead Press', weight: 110, sets: 3, reps: 6, notes: 'PR for 6s' },

      // Her strength sessions
      { date: '2027-01-05', person: 'Her', exercise: 'Hip Thrust', weight: 115, sets: 3, reps: 10, notes: 'Warmup bands first' },
      { date: '2027-01-19', person: 'Her', exercise: 'Hip Thrust', weight: 125, sets: 3, reps: 10, notes: 'Felt strong' },
      { date: '2027-02-02', person: 'Her', exercise: 'Hip Thrust', weight: 135, sets: 3, reps: 10, notes: 'One plate each side!' },
      { date: '2027-02-16', person: 'Her', exercise: 'Hip Thrust', weight: 145, sets: 3, reps: 10, notes: 'Great glute burn' },
      { date: '2027-03-02', person: 'Her', exercise: 'Hip Thrust', weight: 155, sets: 3, reps: 8, notes: 'New PR' },
      { date: '2027-01-12', person: 'Her', exercise: 'Romanian Deadlift', weight: 75, sets: 3, reps: 10, notes: 'Dumbbells' },
      { date: '2027-02-09', person: 'Her', exercise: 'Romanian Deadlift', weight: 85, sets: 3, reps: 10, notes: 'Slow eccentric' },
      { date: '2027-02-23', person: 'Her', exercise: 'Romanian Deadlift', weight: 95, sets: 3, reps: 10, notes: 'Smooth form' },
    ];

    const cardio = [
      // Historical 2023–2026 baseline runs & swims (for multi-year comparison in Demo Mode)
      { date: '2023-06-27', person: 'Me', activity: 'Run', durationMin: 24, distanceMi: 3.0, pace: '8:00 /mi', elevationFt: 110, source: 'Watch', notes: 'Summer starter run' },
      { date: '2023-10-14', person: 'Me', activity: 'Run', durationMin: 58, distanceMi: 6.5, pace: '8:55 /mi', elevationFt: 240, source: 'Watch', notes: 'Crisp fall loop' },
      { date: '2024-04-20', person: 'Me', activity: 'Run', durationMin: 84, distanceMi: 9.2, pace: '9:08 /mi', elevationFt: 350, source: 'Watch', notes: 'Spring long run' },
      { date: '2025-09-12', person: 'Me', activity: 'Run', durationMin: 122, distanceMi: 13.5, pace: '9:02 /mi', elevationFt: 480, source: 'Watch', notes: 'Half-marathon distance build' },
      { date: '2026-01-12', person: 'Me', activity: 'Run', durationMin: 40, distanceMi: 4.1, pace: '9:45 /mi', elevationFt: 165, source: 'Watch', notes: 'Winter base miles' },
      { date: '2026-02-08', person: 'Me', activity: 'Run', durationMin: 52, distanceMi: 5.5, pace: '9:27 /mi', elevationFt: 240, source: 'Watch', notes: 'Park hills' },
      { date: '2026-03-14', person: 'Me', activity: 'Run', durationMin: 60, distanceMi: 6.4, pace: '9:23 /mi', elevationFt: 295, source: 'Watch', notes: 'Spring build' },
      { date: '2026-10-18', person: 'Me', activity: 'Run', durationMin: 152, distanceMi: 16.5, pace: '9:13 /mi', elevationFt: 590, source: 'Watch', notes: 'Peak long run' },
      { date: '2026-09-09', person: 'Me', activity: 'Swim', durationMin: 19.2, distanceMi: 0.51, pace: '2:20 /100m', elevationFt: 0, source: 'Watch', notes: '825 m swim • Pool' },

      // January 2027 runs & cardio
      { date: '2027-01-01', person: 'Me', activity: 'Run', durationMin: 34, distanceMi: 3.5, pace: '9:43 /mi', elevationFt: 145, source: 'Watch', notes: 'New Year shakeout run' },
      { date: '2027-01-03', person: 'Me', activity: 'Run', durationMin: 46, distanceMi: 5.0, pace: '9:12 /mi', elevationFt: 215, source: 'Watch', notes: 'Easy aerobic base' },
      { date: '2027-01-05', person: 'Me', activity: 'Treadmill Run', durationMin: 32, distanceMi: 3.5, pace: '9:09 /mi', elevationFt: 45, source: 'Manual', notes: 'Cold rain outside' },
      { date: '2027-01-07', person: 'Me', activity: 'Swim', durationMin: 28, distanceMi: 0.75, pace: '2:19 /100m', elevationFt: 0, source: 'Watch', notes: '1200 m lap swim' },
      { date: '2027-01-09', person: 'Me', activity: 'Run', durationMin: 56, distanceMi: 6.0, pace: '9:20 /mi', elevationFt: 310, source: 'Watch', notes: 'Weekend long run' },
      { date: '2027-01-12', person: 'Me', activity: 'Run', durationMin: 38, distanceMi: 4.2, pace: '9:03 /mi', elevationFt: 185, source: 'Watch', notes: 'Tempo middle 2 miles' },
      { date: '2027-01-16', person: 'Me', activity: 'Run', durationMin: 66, distanceMi: 7.0, pace: '9:26 /mi', elevationFt: 420, source: 'Watch', notes: 'River trail loop' },
      { date: '2027-01-19', person: 'Me', activity: 'Run', durationMin: 36, distanceMi: 4.0, pace: '9:00 /mi', elevationFt: 160, source: 'Watch', notes: 'Negative splits' },
      { date: '2027-01-21', person: 'Me', activity: 'Swim', durationMin: 32, distanceMi: 0.93, pace: '2:08 /100m', elevationFt: 0, source: 'Watch', notes: '1500 m steady freestyle' },
      { date: '2027-01-23', person: 'Me', activity: 'Run', durationMin: 74, distanceMi: 8.0, pace: '9:15 /mi', elevationFt: 390, source: 'Watch', notes: 'Tested gel at mile 5' },
      { date: '2027-01-26', person: 'Me', activity: 'Treadmill Run', durationMin: 35, distanceMi: 4.0, pace: '8:45 /mi', elevationFt: 60, source: 'Manual', notes: 'Speed intervals' },
      { date: '2027-01-30', person: 'Me', activity: 'Run', durationMin: 64, distanceMi: 7.0, pace: '9:09 /mi', elevationFt: 340, source: 'Watch', notes: 'Cutback week long run' },

      // February 2027 runs & swims
      { date: '2027-02-02', person: 'Me', activity: 'Run', durationMin: 42, distanceMi: 4.8, pace: '8:45 /mi', elevationFt: 205, source: 'Watch', notes: 'Threshold cruise miles' },
      { date: '2027-02-04', person: 'Me', activity: 'Swim', durationMin: 35, distanceMi: 1.03, pace: '2:07 /100m', elevationFt: 0, source: 'Watch', notes: '1650 m endurance set' },
      { date: '2027-02-06', person: 'Me', activity: 'Run', durationMin: 82, distanceMi: 9.0, pace: '9:07 /mi', elevationFt: 485, source: 'Watch', notes: 'Strong finish' },
      { date: '2027-02-09', person: 'Me', activity: 'Run', durationMin: 44, distanceMi: 5.0, pace: '8:48 /mi', elevationFt: 230, source: 'Watch', notes: 'Crisp morning miles' },
      { date: '2027-02-13', person: 'Me', activity: 'Run', durationMin: 92, distanceMi: 10.0, pace: '9:12 /mi', elevationFt: 560, source: 'Watch', notes: 'Double digits!' },
      { date: '2027-02-16', person: 'Me', activity: 'Cycling', durationMin: 40, distanceMi: 11.2, pace: '3:34 /mi', elevationFt: 310, source: 'Watch', notes: 'Active recovery spin' },
      { date: '2027-02-18', person: 'Me', activity: 'Swim', durationMin: 26, distanceMi: 0.78, pace: '2:05 /100m', elevationFt: 0, source: 'Watch', notes: '1250 m pull buoy + intervals' },
      { date: '2027-02-20', person: 'Me', activity: 'Run', durationMin: 99, distanceMi: 11.0, pace: '9:00 /mi', elevationFt: 615, source: 'Watch', notes: 'Race pace last 3 mi' },
      { date: '2027-02-23', person: 'Me', activity: 'Run', durationMin: 43, distanceMi: 5.0, pace: '8:36 /mi', elevationFt: 225, source: 'Watch', notes: 'Feeling fast' },
      { date: '2027-02-27', person: 'Me', activity: 'Run', durationMin: 72, distanceMi: 8.0, pace: '9:00 /mi', elevationFt: 410, source: 'Watch', notes: 'Steady aerobic' },

      // March 2027 runs & swims
      { date: '2027-03-02', person: 'Me', activity: 'Run', durationMin: 45, distanceMi: 5.2, pace: '8:39 /mi', elevationFt: 260, source: 'Watch', notes: 'Goal pace rehearsal' },
      { date: '2027-03-04', person: 'Me', activity: 'Swim', durationMin: 30, distanceMi: 0.93, pace: '2:00 /100m', elevationFt: 0, source: 'Watch', notes: '1500 m strong pacing' },
      { date: '2027-03-06', person: 'Me', activity: 'Run', durationMin: 108, distanceMi: 12.0, pace: '9:00 /mi', elevationFt: 690, source: 'Watch', notes: 'Peak long run!' },
      { date: '2027-03-09', person: 'Me', activity: 'Run', durationMin: 36, distanceMi: 4.2, pace: '8:34 /mi', elevationFt: 175, source: 'Watch', notes: 'Strides at the end' },
      { date: '2027-03-13', person: 'Me', activity: 'Run', durationMin: 70, distanceMi: 8.0, pace: '8:45 /mi', elevationFt: 380, source: 'Watch', notes: 'Taper long run' },
      { date: '2027-03-16', person: 'Me', activity: 'Run', durationMin: 34, distanceMi: 4.0, pace: '8:30 /mi', elevationFt: 150, source: 'Watch', notes: 'Legs feel fresh' },

      // Her cardio sessions
      { date: '2027-01-03', person: 'Her', activity: 'Run', durationMin: 32, distanceMi: 3.1, pace: '10:19 /mi', elevationFt: 130, source: 'Watch', notes: 'Easy 5K' },
      { date: '2027-01-10', person: 'Her', activity: 'Run', durationMin: 38, distanceMi: 3.8, pace: '10:00 /mi', elevationFt: 165, source: 'Watch', notes: 'Park loop' },
      { date: '2027-01-17', person: 'Her', activity: 'Cycling', durationMin: 45, distanceMi: 10.5, pace: '4:17 /mi', elevationFt: 280, source: 'Manual', notes: 'Spin class' },
      { date: '2027-01-24', person: 'Her', activity: 'Run', durationMin: 42, distanceMi: 4.2, pace: '10:00 /mi', elevationFt: 195, source: 'Watch', notes: 'Sunny Sunday run' },
      { date: '2027-02-07', person: 'Her', activity: 'Run', durationMin: 48, distanceMi: 4.8, pace: '10:00 /mi', elevationFt: 220, source: 'Watch', notes: 'Longest run of the year' },
      { date: '2027-02-14', person: 'Her', activity: 'Run', durationMin: 35, distanceMi: 3.5, pace: '10:00 /mi', elevationFt: 140, source: 'Watch', notes: 'Valentine 5K+' },
      { date: '2027-02-21', person: 'Her', activity: 'Run', durationMin: 50, distanceMi: 5.0, pace: '10:00 /mi', elevationFt: 245, source: 'Watch', notes: 'Hit 5 miles!' },
      { date: '2027-03-07', person: 'Her', activity: 'Run', durationMin: 52, distanceMi: 5.3, pace: '9:49 /mi', elevationFt: 270, source: 'Watch', notes: 'Sub-10 pace!' },
      { date: '2027-03-14', person: 'Her', activity: 'Run', durationMin: 40, distanceMi: 4.1, pace: '9:45 /mi', elevationFt: 180, source: 'Watch', notes: 'Great energy' },
      { date: '2027-03-15', person: 'Her', activity: 'Swim', durationMin: 25, distanceMi: 0.62, pace: '2:30 /100m', elevationFt: 0, source: 'Manual', notes: '1000 m easy laps' },
    ];

    const supplemental = [
      // January 2027 (mix of Both, Her, Me including a few partial <30m days)
      { date: '2027-01-01', person: 'Both', activity: 'Walk', durationMin: 45, notes: 'New Year coffee walk' },
      { date: '2027-01-02', person: 'Both', activity: 'Yoga', durationMin: 30, notes: 'Morning flow together' },
      { date: '2027-01-04', person: 'Her', activity: 'Pilates', durationMin: 30, notes: 'Mat pilates video' },
      { date: '2027-01-06', person: 'Her', activity: 'Walk', durationMin: 35, notes: 'Lunchtime neighborhood loop' },
      { date: '2027-01-07', person: 'Both', activity: 'Stretching', durationMin: 20, notes: 'Quick evening mobility' },
      { date: '2027-01-08', person: 'Her', activity: 'Yoga', durationMin: 30, notes: 'Vinyasa flow' },
      { date: '2027-01-09', person: 'Her', activity: 'Walk', durationMin: 40, notes: 'Farmers market walk' },
      { date: '2027-01-10', person: 'Me', activity: 'Mobility', durationMin: 30, notes: 'Hip & ankle prep' },
      { date: '2027-01-11', person: 'Her', activity: 'At-Home Strength', durationMin: 30, notes: 'Core & bands' },
      { date: '2027-01-14', person: 'Both', activity: 'Walk', durationMin: 35, notes: 'Evening sunset walk' },
      { date: '2027-01-15', person: 'Both', activity: 'At-Home Strength', durationMin: 30, notes: 'Living room circuit' },
      { date: '2027-01-16', person: 'Her', activity: 'Yoga', durationMin: 45, notes: 'Saturday studio class' },
      { date: '2027-01-17', person: 'Me', activity: 'Walk', durationMin: 30, notes: 'Recovery walk' },
      { date: '2027-01-18', person: 'Her', activity: 'Walk', durationMin: 30, notes: 'Brisk afternoon walk' },
      { date: '2027-01-20', person: 'Her', activity: 'Pilates', durationMin: 30, notes: 'Core burner' },
      { date: '2027-01-21', person: 'Both', activity: 'Walk', durationMin: 30, notes: 'Post-dinner stroll' },
      { date: '2027-01-22', person: 'Her', activity: 'Yoga', durationMin: 30, notes: 'Gentle flow' },
      { date: '2027-01-23', person: 'Her', activity: 'Walk', durationMin: 45, notes: 'Long Saturday walk' },
      { date: '2027-01-24', person: 'Me', activity: 'Stretching', durationMin: 15, notes: 'Post-long-run recovery' },
      { date: '2027-01-25', person: 'Her', activity: 'At-Home Strength', durationMin: 30, notes: 'Upper body dumbbells' },
      { date: '2027-01-28', person: 'Both', activity: 'Yoga', durationMin: 30, notes: 'Deep stretch' },
      { date: '2027-01-29', person: 'Both', activity: 'Walk', durationMin: 35, notes: 'Friday walk' },
      { date: '2027-01-31', person: 'Both', activity: 'Hike', durationMin: 60, notes: 'Local trail hike' },

      // February 2027
      { date: '2027-02-01', person: 'Her', activity: 'Walk', durationMin: 30, notes: 'Morning steps' },
      { date: '2027-02-03', person: 'Her', activity: 'Yoga', durationMin: 30, notes: 'Evening unwind' },
      { date: '2027-02-04', person: 'Both', activity: 'Walk', durationMin: 35, notes: 'Quick neighborhood loop' },
      { date: '2027-02-05', person: 'Her', activity: 'Pilates', durationMin: 30, notes: 'Core session' },
      { date: '2027-02-06', person: 'Her', activity: 'Walk', durationMin: 45, notes: 'Coffee & park walk' },
      { date: '2027-02-07', person: 'Me', activity: 'Mobility', durationMin: 30, notes: 'Foam roll & hip openers' },
      { date: '2027-02-08', person: 'Her', activity: 'At-Home Strength', durationMin: 30, notes: 'Full body' },
      { date: '2027-02-11', person: 'Both', activity: 'Walk', durationMin: 30, notes: 'Midweek recharge' },
      { date: '2027-02-12', person: 'Both', activity: 'Core', durationMin: 20, notes: 'Quick ab circuit' },
      { date: '2027-02-13', person: 'Her', activity: 'Yoga', durationMin: 45, notes: 'Weekend flow' },
      { date: '2027-02-14', person: 'Both', activity: 'Walk', durationMin: 45, notes: 'Valentine park walk' },
      { date: '2027-02-15', person: 'Her', activity: 'Walk', durationMin: 30, notes: 'Afternoon break' },
      { date: '2027-02-17', person: 'Her', activity: 'Pilates', durationMin: 30, notes: 'Lower body focus' },
      { date: '2027-02-18', person: 'Both', activity: 'Walk', durationMin: 35, notes: 'Evening loop' },
      { date: '2027-02-20', person: 'Her', activity: 'Yoga', durationMin: 40, notes: 'Saturday yoga' },
      { date: '2027-02-21', person: 'Me', activity: 'Walk', durationMin: 30, notes: 'Easy recovery walk' },
      { date: '2027-02-22', person: 'Her', activity: 'At-Home Strength', durationMin: 30, notes: 'Dumbbells + bands' },
      { date: '2027-02-25', person: 'Both', activity: 'Walk', durationMin: 30, notes: 'Sunny walk' },
      { date: '2027-02-26', person: 'Both', activity: 'Stretching', durationMin: 30, notes: 'Full body recovery' },
      { date: '2027-02-28', person: 'Both', activity: 'Hike', durationMin: 60, notes: 'Sunday trail loop' },

      // March 2027 (building an active streak through Mar 18)
      { date: '2027-03-01', person: 'Her', activity: 'Yoga', durationMin: 30, notes: 'Monday reset' },
      { date: '2027-03-03', person: 'Her', activity: 'Walk', durationMin: 35, notes: 'Lunch walk' },
      { date: '2027-03-04', person: 'Both', activity: 'Walk', durationMin: 35, notes: 'Spring air walk' },
      { date: '2027-03-05', person: 'Her', activity: 'Pilates', durationMin: 30, notes: 'Core + glutes' },
      { date: '2027-03-06', person: 'Her', activity: 'Walk', durationMin: 40, notes: 'Saturday stroll' },
      { date: '2027-03-07', person: 'Me', activity: 'Stretching', durationMin: 30, notes: 'Post-12-miler recovery' },
      { date: '2027-03-08', person: 'Both', activity: 'Yoga', durationMin: 30, notes: 'Evening stretch' },
      { date: '2027-03-09', person: 'Her', activity: 'Walk', durationMin: 30, notes: 'Neighborhood loop' },
      { date: '2027-03-10', person: 'Both', activity: 'Walk', durationMin: 40, notes: 'Coffee walk' },
      { date: '2027-03-11', person: 'Both', activity: 'At-Home Strength', durationMin: 30, notes: 'Quick circuit' },
      { date: '2027-03-12', person: 'Both', activity: 'Walk', durationMin: 35, notes: 'Friday walk' },
      { date: '2027-03-13', person: 'Her', activity: 'Yoga', durationMin: 45, notes: 'Weekend class' },
      { date: '2027-03-14', person: 'Me', activity: 'Walk', durationMin: 35, notes: 'Sunday walk' },
      { date: '2027-03-15', person: 'Both', activity: 'Walk', durationMin: 30, notes: 'Evening walk' },
      { date: '2027-03-16', person: 'Her', activity: 'Pilates', durationMin: 30, notes: 'Mat flow' },
      { date: '2027-03-17', person: 'Both', activity: 'Yoga', durationMin: 30, notes: 'Midweek mobility' },
      { date: '2027-03-18', person: 'Both', activity: 'Walk', durationMin: 45, notes: 'Golden hour walk' },
    ];

    return { weights, cardio, supplemental };
  }

  App.DemoData = {
    create: createDemoData,
  };
})(window);
