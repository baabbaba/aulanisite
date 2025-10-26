import axios from "axios";

const ROBLOX_API_BASE = "https://users.roblox.com/v1";
const ROBLOX_GROUPS_API = "https://groups.roblox.com/v1";
const GROUP_ID = 10260222;

// Minimum rank ID for Supervisor+ (this will need to be adjusted based on actual group ranks)
const SUPERVISOR_MIN_RANK = 5;

export interface RobloxUserInfo {
  id: number;
  username: string;
  displayName: string;
}

export interface GroupMembershipInfo {
  groupId: number;
  rank: {
    id: number;
    name: string;
  };
}

export async function getUserByUsername(username: string): Promise<RobloxUserInfo | null> {
  try {
    const response = await axios.post(`${ROBLOX_API_BASE}/usernames/users`, {
      usernames: [username],
      excludeBannedUsers: true,
    });

    if (response.data?.data && response.data.data.length > 0) {
      const user = response.data.data[0];
      return {
        id: user.id,
        username: user.name,
        displayName: user.displayName,
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching Roblox user:", error);
    return null;
  }
}

export async function getUserAboutMe(userId: number): Promise<string> {
  try {
    const response = await axios.get(`${ROBLOX_API_BASE}/users/${userId}`);
    return response.data?.description || "";
  } catch (error) {
    console.error("Error fetching user About Me:", error);
    return "";
  }
}

export async function getGroupMembershipForUser(userId: number): Promise<GroupMembershipInfo | null> {
  try {
    const response = await axios.get(`${ROBLOX_GROUPS_API}/users/${userId}/groups/roles`);
    
    if (response.data?.data) {
      const membership = response.data.data.find((group: any) => group.group.id === GROUP_ID);
      
      if (membership) {
        return {
          groupId: membership.group.id,
          rank: {
            id: membership.role.rank,
            name: membership.role.name,
          },
        };
      }
    }
    return null;
  } catch (error) {
    console.error("Error fetching group membership:", error);
    return null;
  }
}

export async function verifyUserCode(username: string, code: string): Promise<boolean> {
  try {
    const user = await getUserByUsername(username);
    if (!user) {
      return false;
    }

    const aboutMe = await getUserAboutMe(user.id);
    return aboutMe.includes(code);
  } catch (error) {
    console.error("Error verifying user code:", error);
    return false;
  }
}

export async function verifyUserRank(userId: number): Promise<{ valid: boolean; rank?: string; rankId?: number }> {
  try {
    const membership = await getGroupMembershipForUser(userId);
    
    if (!membership) {
      return { valid: false };
    }

    // Check if user has Supervisor+ rank (rank ID >= 5 typically)
    // The exact rank mappings should be adjusted based on your group structure
    const isSupervisorPlus = membership.rank.id >= SUPERVISOR_MIN_RANK;
    
    return {
      valid: isSupervisorPlus,
      rank: membership.rank.name,
      rankId: membership.rank.id,
    };
  } catch (error) {
    console.error("Error verifying user rank:", error);
    return { valid: false };
  }
}

// Map rank IDs to standardized rank names
export function mapRankIdToName(rankId: number): string {
  // This mapping should be adjusted based on your actual group structure
  if (rankId >= 250) return "Executive Board";
  if (rankId >= 200) return "Board of Directors";
  if (rankId >= 150) return "Director";
  if (rankId >= 100) return "Senior Manager";
  if (rankId >= 50) return "Manager";
  if (rankId >= 5) return "Supervisor";
  return "Staff";
}
