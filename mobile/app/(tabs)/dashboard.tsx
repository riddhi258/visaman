
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { applicantsApi, tasksApi } from "../../lib/api";

const STAGE_COLOR: Record<string, string> = {
  lead_generation: "#d97706",
  counselling: "#7c3aed",
  documentation: "#2563eb",
  application: "#0d9488",
  offer_letter: "#16a34a",
  visa_filing: "#4f46e5",
  post_visa: "#0284c7",
};

const STAGE_LABEL: Record<string, string> = {
  lead_generation: "Lead",
  counselling: "Counsel",
  documentation: "Docs",
  application: "Apply",
  offer_letter: "Offer",
  visa_filing: "Filing",
  post_visa: "Post-Visa",
};

const ROLE_STAGES: Record<string, string[]> = {
  counsellor: ["lead_generation", "counselling"],
  doc_officer: ["documentation"],
  visa_officer: [
    "application",
    "offer_letter",
    "visa_filing",
    "post_visa",
  ],
  accounts: [],
  owner: [
    "lead_generation",
    "counselling",
    "documentation",
    "application",
    "offer_letter",
    "visa_filing",
    "post_visa",
  ],
};

// Web and native shadow compatibility
const cardShadow = Platform.select({
  web: {
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.04)",
  } as any,
  default: {
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
});

const taskShadow = Platform.select({
  web: {
    boxShadow: "0px 1px 6px rgba(0, 0, 0, 0.04)",
  } as any,
  default: {
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
});

export default function DashboardScreen() {
  const [profile, setProfile] = useState<any>(null);
  const [myWork, setMyWork] = useState<any[]>([]);
  const [queue, setQueue] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      const raw = await SecureStore.getItemAsync("visman_profile");

      if (!raw) {
        router.replace("/login");
        return;
      }

      const p = JSON.parse(raw);
      setProfile(p);

      const [apsRes, taskRes] = await Promise.all([
        applicantsApi.list({ closed: false }),
        tasksApi.list(),
      ]);

      const aps: any[] = apsRes.data || [];
      const myStages = ROLE_STAGES[p.role] || [];

      setMyWork(
        aps.filter((a) => a.stage_assignee_id === p.id)
      );

      setQueue(
        aps.filter(
          (a) =>
            myStages.includes(a.current_stage) &&
            !a.stage_assignee_id
        )
      );

      setTasks(
        (taskRes.data || []).filter(
          (t: any) => t.assigned_to === p.id
        )
      );
    } catch (error) {
      router.replace("/login");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleLogout() {
    await SecureStore.deleteItemAsync("visman_token");
    await SecureStore.deleteItemAsync("visman_profile");
    router.replace("/login");
  }

  async function handlePickup(id: string) {
    try {
      await applicantsApi.pickUp(id);

      Alert.alert(
        "Picked up!",
        "Go to My Applicants to start working."
      );

      load();
    } catch (e: any) {
      Alert.alert(
        "Error",
        e?.response?.data?.detail || "Failed"
      );
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadText}>Loading…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>
            Welcome, {profile?.full_name?.split(" ")[0]} 👋
          </Text>

          <Text style={styles.role}>
            {profile?.role
              ?.replace("_", " ")
              .replace(/\b\w/g, (c: string) => c.toUpperCase())}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleLogout}
          style={styles.logoutBtn}
        >
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        {[
          {
            label: "In queue",
            value: queue.length,
            color: "#f59e0b",
            bg: "#fffbeb",
          },
          {
            label: "My active",
            value: myWork.length,
            color: "#4f46e5",
            bg: "#eef2ff",
          },
          {
            label: "Tasks",
            value: tasks.filter((t) => !t.is_done).length,
            color: "#16a34a",
            bg: "#f0fdf4",
          },
        ].map((s) => (
          <View
            key={s.label}
            style={[
              styles.statCard,
              { backgroundColor: s.bg },
            ]}
          >
            <Text
              style={[
                styles.statValue,
                { color: s.color },
              ]}
            >
              {s.value}
            </Text>

            <Text style={styles.statLabel}>
              {s.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Queue */}
      {queue.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Incoming queue ({queue.length})
          </Text>

          {queue.map((ap) => (
            <View key={ap.id} style={styles.apCard}>
              <Text style={styles.flag}>
                {ap.country?.flag_emoji || "🌐"}
              </Text>

              <View style={{ flex: 1 }}>
                <Text style={styles.apName}>
                  {ap.full_name}
                </Text>

                <Text style={styles.apSub}>
                  {ap.country?.name} · {ap.course}
                </Text>

                <View
                  style={[
                    styles.stagePill,
                    {
                      backgroundColor:
                        (STAGE_COLOR[ap.current_stage] || "#6b7280") +
                        "22",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.stagePillText,
                      {
                        color:
                          STAGE_COLOR[ap.current_stage] ||
                          "#6b7280",
                      },
                    ]}
                  >
                    {STAGE_LABEL[ap.current_stage] ||
                      ap.current_stage}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.pickupBtn}
                onPress={() => handlePickup(ap.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickupText}>
                  Pick up
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* My work */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          My work ({myWork.length})
        </Text>

        {myWork.length === 0 ? (
          <Text style={styles.empty}>
            No applicants assigned yet.
          </Text>
        ) : (
          myWork.map((ap) => (
            <View key={ap.id} style={styles.apCard}>
              <Text style={styles.flag}>
                {ap.country?.flag_emoji || "🌐"}
              </Text>

              <View style={{ flex: 1 }}>
                <Text style={styles.apName}>
                  {ap.full_name}
                </Text>

                <Text style={styles.apSub}>
                  {ap.country?.name} · {ap.course}
                </Text>

                <View
                  style={[
                    styles.stagePill,
                    {
                      backgroundColor:
                        (STAGE_COLOR[ap.current_stage] || "#6b7280") +
                        "22",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.stagePillText,
                      {
                        color:
                          STAGE_COLOR[ap.current_stage] ||
                          "#6b7280",
                      },
                    ]}
                  >
                    {STAGE_LABEL[ap.current_stage] ||
                      ap.current_stage}
                  </Text>
                </View>
              </View>

              {ap.stage_deadline && (
                <View style={styles.dlPill}>
                  <Text style={styles.dlText}>
                    {new Date(
                      ap.stage_deadline
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </Text>
                </View>
              )}
            </View>
          ))
        )}
      </View>

      {/* Tasks */}
      {tasks.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            My tasks
          </Text>

          {tasks.map((t) => (
            <View key={t.id} style={styles.taskRow}>
              <View
                style={[
                  styles.taskCheck,
                  t.is_done && styles.taskCheckDone,
                ]}
              >
                {t.is_done && (
                  <Text style={styles.checkMark}>✓</Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.taskTitle,
                    t.is_done && styles.taskDone,
                  ]}
                >
                  {t.title}
                </Text>

                {t.due_date && (
                  <Text style={styles.taskDue}>
                    Due{" "}
                    {new Date(
                      t.due_date
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadText: {
    fontSize: 14,
    color: "#9ca3af",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  welcome: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },

  role: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },

  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#fef2f2",
    borderRadius: 8,
  },

  logoutText: {
    fontSize: 12,
    color: "#dc2626",
    fontWeight: "600",
  },

  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },

  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },

  statValue: {
    fontSize: 24,
    fontWeight: "700",
  },

  statLabel: {
    fontSize: 11,
    color: "#6b7280",
    marginTop: 3,
  },

  section: {
    marginBottom: 24,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 10,
  },

  apCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    ...cardShadow,
  },

  flag: {
    fontSize: 26,
  },

  apName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
  },

  apSub: {
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 1,
  },

  stagePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    marginTop: 5,
  },

  stagePillText: {
    fontSize: 10,
    fontWeight: "600",
  },

  pickupBtn: {
    backgroundColor: "#f59e0b",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },

  pickupText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },

  dlPill: {
    backgroundColor: "#dbeafe",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },

  dlText: {
    fontSize: 10,
    color: "#1d4ed8",
    fontWeight: "600",
  },

  empty: {
    fontSize: 13,
    color: "#9ca3af",
    textAlign: "center",
    paddingVertical: 20,
  },

  taskRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    ...taskShadow,
  },

  taskCheck: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#d1d5db",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },

  taskCheckDone: {
    backgroundColor: "#16a34a",
    borderColor: "#16a34a",
  },

  checkMark: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },

  taskTitle: {
    fontSize: 13,
    color: "#111827",
  },

  taskDone: {
    textDecorationLine: "line-through",
    color: "#9ca3af",
  },

  taskDue: {
    fontSize: 10,
    color: "#9ca3af",
    marginTop: 3,
  },
});
