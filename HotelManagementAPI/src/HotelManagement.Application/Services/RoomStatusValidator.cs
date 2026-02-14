using HotelManagement.Domain.Enums;

namespace HotelManagement.Application.Services;

/// <summary>
/// Validates room status transitions and ensures business logic consistency
/// </summary>
public static class RoomStatusValidator
{
    /// <summary>
    /// Validates if a room status transition is allowed
    /// </summary>
    public static bool IsValidTransition(RoomStatus from, RoomStatus to)
    {
        // Maintenance can be set from any state and can only transition to Available
        if (from == RoomStatus.Maintenance)
        {
            return to == RoomStatus.Available;
        }

        if (to == RoomStatus.Maintenance)
        {
            // Can set maintenance from any state
            return true;
        }

        // Define valid transitions
        return from switch
        {
            RoomStatus.Available => to is RoomStatus.Reserved or RoomStatus.Occupied or RoomStatus.Maintenance,
            RoomStatus.Reserved => to is RoomStatus.Occupied or RoomStatus.Available or RoomStatus.Maintenance,
            RoomStatus.Occupied => to is RoomStatus.Cleaning or RoomStatus.Maintenance,
            RoomStatus.Cleaning => to is RoomStatus.Available or RoomStatus.Reserved or RoomStatus.Maintenance,
            RoomStatus.Maintenance => to == RoomStatus.Available,
            _ => false
        };
    }

    /// <summary>
    /// Gets a user-friendly message explaining why a transition is invalid
    /// </summary>
    public static string GetInvalidTransitionMessage(RoomStatus from, RoomStatus to)
    {
        if (from == to)
        {
            return "Room is already in this status";
        }

        if (!IsValidTransition(from, to))
        {
            return $"Cannot change room status from {from} to {to}. " +
                   $"Valid transitions from {from} are: {GetValidTransitions(from)}";
        }

        return string.Empty;
    }

    private static string GetValidTransitions(RoomStatus from)
    {
        return from switch
        {
            RoomStatus.Available => "Reserved, Occupied, or Maintenance",
            RoomStatus.Reserved => "Occupied, Available, or Maintenance",
            RoomStatus.Occupied => "Cleaning or Maintenance",
            RoomStatus.Cleaning => "Available, Reserved, or Maintenance",
            RoomStatus.Maintenance => "Available",
            _ => "None"
        };
    }

    /// <summary>
    /// Validates room status based on current reservations
    /// </summary>
    public static bool IsStatusConsistentWithReservations(
        RoomStatus currentStatus,
        bool hasActiveReservation,
        bool hasCheckedInReservation,
        bool hasUpcomingReservation)
    {
        // If room is in maintenance, it's always valid (maintenance overrides everything)
        if (currentStatus == RoomStatus.Maintenance)
        {
            return true;
        }

        // If there's a checked-in reservation, room should be Occupied
        if (hasCheckedInReservation && currentStatus != RoomStatus.Occupied)
        {
            return false;
        }

        // If there's an active (but not checked-in) reservation, room could be Reserved
        if (hasActiveReservation && !hasCheckedInReservation)
        {
            return currentStatus is RoomStatus.Reserved or RoomStatus.Available;
        }

        // If there's an upcoming reservation but not active yet, room could be Available or Reserved
        if (hasUpcomingReservation && !hasActiveReservation)
        {
            return currentStatus is RoomStatus.Available or RoomStatus.Reserved;
        }

        // No active reservations - room should be Available or Cleaning
        if (!hasActiveReservation && !hasUpcomingReservation)
        {
            return currentStatus is RoomStatus.Available or RoomStatus.Cleaning;
        }

        return true;
    }
}

