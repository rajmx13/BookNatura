import os
import shutil
import datetime


def backup_database(db_path: str = "./catalogador.db", backup_dir: str = "./data/backups") -> str:
    if not os.path.exists(db_path):
        raise FileNotFoundError(f"Database file not found at {db_path}")

    os.makedirs(backup_dir, exist_ok=True)
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"catalogador_backup_{timestamp}.db"
    backup_path = os.path.join(backup_dir, backup_filename)

    shutil.copy2(db_path, backup_path)
    return backup_path


if __name__ == "__main__":
    bpath = backup_database()
    print(f"Backup created successfully: {bpath}")
