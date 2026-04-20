<?php
require_once '../config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    $pdo = getDB();

    // GET - liste ou recherche
    if ($method === 'GET') {
        if ($action === 'search') {
            $q = '%' . trim($_GET['q'] ?? '') . '%';
            $marque = $_GET['marque'] ?? '';
            $prix_max = $_GET['prix_max'] ?? null;

            $sql = "SELECT c.*, 
                       GROUP_CONCAT(DISTINCT co.nom ORDER BY co.nom SEPARATOR ', ') AS couleurs,
                       GROUP_CONCAT(DISTINCT p.valeur ORDER BY p.valeur SEPARATOR ', ') AS pointures,
                       COALESCE(SUM(s.stock), 0) AS stock_total
                    FROM chaussure c
                    LEFT JOIN stock s ON s.chaussure_id = c.id
                    LEFT JOIN couleur co ON co.id = s.couleur_id
                    LEFT JOIN pointure p ON p.id = s.pointure_id
                    WHERE (c.nom LIKE :q OR c.marque LIKE :q2)";

            $params = [':q' => $q, ':q2' => $q];

            if ($marque) {
                $sql .= " AND c.marque = :marque";
                $params[':marque'] = $marque;
            }
            if ($prix_max) {
                $sql .= " AND c.prix <= :prix_max";
                $params[':prix_max'] = (float)$prix_max;
            }

            $sql .= " GROUP BY c.id ORDER BY c.marque, c.nom";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);

        } elseif ($action === 'stats') {
            $stats = [];
            $stats['total_modeles'] = $pdo->query("SELECT COUNT(*) FROM chaussure")->fetchColumn();
            $stats['total_stock'] = $pdo->query("SELECT COALESCE(SUM(stock),0) FROM stock")->fetchColumn();
            $stats['marques'] = $pdo->query("SELECT COUNT(DISTINCT marque) FROM chaussure")->fetchColumn();
            $stats['prix_moyen'] = round($pdo->query("SELECT AVG(prix) FROM chaussure")->fetchColumn(), 2);
            $stats['par_marque'] = $pdo->query("SELECT marque, COUNT(*) as nb, SUM(s.stock) as stock
                FROM chaussure c LEFT JOIN stock s ON s.chaussure_id = c.id
                GROUP BY marque ORDER BY nb DESC")->fetchAll();
            echo json_encode(['success' => true, 'data' => $stats]);

        } elseif ($action === 'detail') {
            $id = (int)($_GET['id'] ?? 0);
            $stmt = $pdo->prepare("SELECT c.*, 
                co.nom AS couleur, p.valeur AS pointure, s.stock AS qte, s.id AS stock_id,
                co.id AS couleur_id, p.id AS pointure_id
                FROM chaussure c
                JOIN stock s ON s.chaussure_id = c.id
                JOIN couleur co ON co.id = s.couleur_id
                JOIN pointure p ON p.id = s.pointure_id
                WHERE c.id = :id ORDER BY p.valeur, co.nom");
            $stmt->execute([':id' => $id]);
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);

        } elseif ($action === 'marques') {
            $rows = $pdo->query("SELECT DISTINCT marque FROM chaussure ORDER BY marque")->fetchAll();
            echo json_encode(['success' => true, 'data' => array_column($rows, 'marque')]);

        } elseif ($action === 'couleurs') {
            $rows = $pdo->query("SELECT * FROM couleur ORDER BY nom")->fetchAll();
            echo json_encode(['success' => true, 'data' => $rows]);

        } elseif ($action === 'pointures') {
            $rows = $pdo->query("SELECT * FROM pointure ORDER BY valeur")->fetchAll();
            echo json_encode(['success' => true, 'data' => $rows]);

        } else {
            // Liste complète
            $stmt = $pdo->query("SELECT c.*, 
                GROUP_CONCAT(DISTINCT co.nom ORDER BY co.nom SEPARATOR ', ') AS couleurs,
                GROUP_CONCAT(DISTINCT p.valeur ORDER BY p.valeur SEPARATOR ', ') AS pointures,
                COALESCE(SUM(s.stock), 0) AS stock_total
                FROM chaussure c
                LEFT JOIN stock s ON s.chaussure_id = c.id
                LEFT JOIN couleur co ON co.id = s.couleur_id
                LEFT JOIN pointure p ON p.id = s.pointure_id
                GROUP BY c.id ORDER BY c.marque, c.nom");
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
        }
    }

    // POST - ajout chaussure
    elseif ($method === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);

        if ($action === 'add_chaussure') {
            $stmt = $pdo->prepare("INSERT INTO chaussure (nom, marque, prix) VALUES (:nom, :marque, :prix)");
            $stmt->execute([
                ':nom'    => trim($data['nom'] ?? ''),
                ':marque' => trim($data['marque'] ?? ''),
                ':prix'   => (float)($data['prix'] ?? 0),
            ]);
            $newId = $pdo->lastInsertId();

            // Ajouter stocks si fournis
            if (!empty($data['stocks'])) {
                $stmtS = $pdo->prepare("INSERT INTO stock (chaussure_id, couleur_id, pointure_id, stock) VALUES (:cid, :coid, :pid, :s)");
                foreach ($data['stocks'] as $row) {
                    $stmtS->execute([
                        ':cid'  => $newId,
                        ':coid' => (int)$row['couleur_id'],
                        ':pid'  => (int)$row['pointure_id'],
                        ':s'    => (int)$row['stock'],
                    ]);
                }
            }
            echo json_encode(['success' => true, 'id' => $newId, 'message' => 'Chaussure ajoutée avec succès']);

        } elseif ($action === 'update_stock') {
            $stmt = $pdo->prepare("UPDATE stock SET stock = :s WHERE id = :id");
            $stmt->execute([':s' => (int)$data['stock'], ':id' => (int)$data['stock_id']]);
            echo json_encode(['success' => true, 'message' => 'Stock mis à jour']);
        }
    }

    // DELETE
    elseif ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? 0);
        $pdo->prepare("DELETE FROM stock WHERE chaussure_id = :id")->execute([':id' => $id]);
        $pdo->prepare("DELETE FROM chaussure WHERE id = :id")->execute([':id' => $id]);
        echo json_encode(['success' => true, 'message' => 'Chaussure supprimée']);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
