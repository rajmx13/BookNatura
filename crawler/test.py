import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from crawler.runner import CrawlerRunner


def run_test():
    print("Running crawler in TEST MODE (5 pages)...")
    runner = CrawlerRunner(delay=0.3, timeout=20)
    session = runner.run(max_pages=5)
    print(f"Test run completed. Session #{session.id} finished with status: {session.status}")


if __name__ == "__main__":
    run_test()
