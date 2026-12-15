import pytest
from app.services.code_review import CodeReviewService, ComplexityVisitor
import ast


@pytest.fixture
def code_review_service():
    return CodeReviewService()


class TestComplexityVisitor:
    def test_simple_function(self):
        code = """
def hello():
    return "world"
"""
        tree = ast.parse(code)
        visitor = ComplexityVisitor()
        visitor.visit(tree)
        
        assert visitor.loop_count == 0
        assert visitor.max_nesting == 0
        assert visitor.get_time_complexity() == "O(1)"
        assert visitor.get_space_complexity() == "O(1)"

    def test_single_loop(self):
        code = """
def sum_array(arr):
    total = 0
    for x in arr:
        total += x
    return total
"""
        tree = ast.parse(code)
        visitor = ComplexityVisitor()
        visitor.visit(tree)
        
        assert visitor.loop_count == 1
        assert visitor.get_time_complexity() == "O(n)"
        assert visitor.get_space_complexity() == "O(1)"

    def test_nested_loops(self):
        code = """
def matrix_multiply(a, b):
    result = []
    for i in range(len(a)):
        row = []
        for j in range(len(b[0])):
            row.append(0)
        result.append(row)
    return result
"""
        tree = ast.parse(code)
        visitor = ComplexityVisitor()
        visitor.visit(tree)
        
        assert visitor.loop_count == 2
        assert visitor.max_nesting == 2
        assert visitor.get_time_complexity() == "O(n^2)"
        assert visitor.get_space_complexity() == "O(1)"

    def test_recursive_function(self):
        code = """
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)
"""
        tree = ast.parse(code)
        visitor = ComplexityVisitor()
        visitor.visit(tree)
        
        assert visitor.recursive_calls == 1
        assert visitor.get_space_complexity() == "O(n)"

    def test_list_comprehension(self):
        code = """
def squares(n):
    return [x * x for x in range(n)]
"""
        tree = ast.parse(code)
        visitor = ComplexityVisitor()
        visitor.visit(tree)
        
        assert visitor.loop_count == 1
        assert visitor.get_time_complexity() == "O(n)"


class TestCodeReviewService:
    @pytest.mark.asyncio
    async def test_python_syntax_error(self, code_review_service):
        code = "def hello(:\n    return 'world'"
        result = await code_review_service.review_code(code, "python", "beginner")
        
        assert result["status"] == "completed"
        assert any(issue["type"] == "syntax" for issue in result["issues"])

    @pytest.mark.asyncio
    async def test_valid_python_code(self, code_review_service):
        code = """
def fibonacci(n):
    if n <= 0:
        return []
    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[-1] + fib[-2])
    return fib
"""
        result = await code_review_service.review_code(code, "python", "beginner")
        
        assert result["status"] == "completed"
        assert "complexity" in result
        assert result["complexity"]["time_complexity"] == "O(n)"

    @pytest.mark.asyncio
    async def test_security_issue_detection(self, code_review_service):
        code = """
import os
user_input = input("Enter command: ")
os.system(user_input)
"""
        result = await code_review_service.review_code(code, "python", "beginner")
        
        assert result["status"] == "completed"
        # Should detect security issue
        security_issues = [i for i in result["issues"] if i["type"] == "security"]
        assert len(security_issues) > 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])