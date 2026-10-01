using System.Collections.Concurrent;

namespace Sivilab.WebApi.Services
{
    public static class SessionManager
    {
        // Maps UserId to CurrentSessionId
        private static readonly ConcurrentDictionary<string, string> _activeSessions = new ConcurrentDictionary<string, string>();

        public static void SetSession(string userId, string sessionId)
        {
            _activeSessions[userId] = sessionId;
        }

        public static string? GetSession(string userId)
        {
            _activeSessions.TryGetValue(userId, out var sessionId);
            return sessionId;
        }
    }
}
