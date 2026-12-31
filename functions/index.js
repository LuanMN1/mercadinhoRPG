import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

initializeApp();

const MASTER_UID = "vcIQLg5XBtguLS0slkRMPVTXozF3";

export const deletePlayerAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Entre como mestre.");
  if (request.auth.uid !== MASTER_UID) throw new HttpsError("permission-denied", "Somente o mestre pode excluir contas.");

  const uid = typeof request.data?.uid === "string" ? request.data.uid : "";
  if (!uid || uid === MASTER_UID) throw new HttpsError("invalid-argument", "Conta inválida.");

  const db = getFirestore();
  const userRef = db.collection("usuarios").doc(uid);
  const snap = await userRef.get();
  if (!snap.exists) throw new HttpsError("not-found", "Cadastro não encontrado.");
  const data = snap.data();
  if (data?.role !== "jogador") throw new HttpsError("failed-precondition", "Somente contas de jogadores podem ser excluídas.");

  try {
    await getAuth().deleteUser(uid);
  } catch (error) {
    if (error?.code !== "auth/user-not-found") {
      console.error("Erro ao remover login:", error);
      throw new HttpsError("internal", "Não foi possível remover o login do Authentication.");
    }
  }

  const batch = db.batch();
  batch.delete(userRef);
  if (typeof data?.username === "string" && data.username) batch.delete(db.collection("usernames").doc(data.username));
  await batch.commit();
  return { success: true };
});
