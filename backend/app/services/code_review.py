import ast
import json
import os
import re
import subprocess
import tempfile
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

import structlog

from app.schemas.review import IssueSeverity, IssueType
from app.services.ai_provider import get_ai_provider

logger = structlog.get_logger()


@dataclass
class StaticIssue:
    type: IssueType
    severity: IssueSeverity
    line: int
    column: int
    end_line: Optional[int]
    end_column: Optional[int]
    message: str
    rule_id: str
    source: str = "static"


class CodeReviewService:
    def __init__(self):
        self.ai_provider = get_ai_provider()

    async def review_code(
        self,
        code: str,
        language: str,
        skill_level: str = "beginner",
        filename: Optional[str] = None,
    ) -> Dict[str, Any]:
        # 1. Static analysis
        static_issues = await self._run_static_analysis(code, language, filename)

        # 2. AI review
        ai_result = await self._ai_review(code, language, static_issues, skill_level)

        # 3. Big O analysis
        complexity = await self._analyze_complexity(code, language)

        # 4. Combine results
        return self._combine_results(
            static_issues, ai_result, complexity, code, language
        )

    async def _run_static_analysis(
        self, code: str, language: str, filename: Optional[str] = None
    ) -> List[StaticIssue]:
        issues = []

        if language == "python":
            issues.extend(await self._analyze_python(code, filename))
        elif language in ("javascript", "typescript"):
            issues.extend(await self._analyze_js_ts(code, language, filename))

        return issues

    async def _analyze_python(
        self, code: str, filename: Optional[str] = None
    ) -> List[StaticIssue]:
        issues = []

        # Syntax check with AST
        try:
            ast.parse(code)
        except SyntaxError as e:
            issues.append(
                StaticIssue(
                    type=IssueType.SYNTAX,
                    severity=IssueSeverity.CRITICAL,
                    line=e.lineno or 1,
                    column=e.offset or 0,
                    end_line=e.end_lineno,
                    end_column=e.end_offset,
                    message=f"Syntax error: {e.msg}",
                    rule_id="python:syntax_error",
                )
            )
            return issues  # Can't analyze further if syntax is broken

        # Ruff linting
        try:
            with tempfile.NamedTemporaryFile(
                mode="w", suffix=".py", delete=False, encoding="utf-8"
            ) as f:
                f.write(code)
                temp_file = f.name

            result = subprocess.run(
                ["ruff", "check", "--output-format=json", temp_file],
                capture_output=True,
                text=True,
                timeout=30,
            )

            if result.stdout:
                ruff_issues = json.loads(result.stdout)
                for issue in ruff_issues:
                    issues.append(
                        StaticIssue(
                            type=self._map_ruff_type(issue.get("code", "")),
                            severity=self._map_ruff_severity(issue.get("code", "")),
                            line=issue["location"]["row"],
                            column=issue["location"]["column"],
                            end_line=issue["end_location"]["row"],
                            end_column=issue["end_location"]["column"],
                            message=issue["message"],
                            rule_id=f"ruff:{issue['code']}",
                        )
                    )

            os.unlink(temp_file)
        except Exception as e:
            logger.warning("ruff_analysis_failed", error=str(e))

        # Pylint for more checks
        try:
            with tempfile.NamedTemporaryFile(
                mode="w", suffix=".py", delete=False, encoding="utf-8"
            ) as f:
                f.write(code)
                temp_file = f.name

            result = subprocess.run(
                ["pylint", "--output-format=json", temp_file],
                capture_output=True,
                text=True,
                timeout=60,
            )

            if result.stdout:
                pylint_issues = json.loads(result.stdout)
                for issue in pylint_issues:
                    issues.append(
                        StaticIssue(
                            type=self._map_pylint_type(issue.get("type", "")),
                            severity=self._map_pylint_severity(issue.get("type", "")),
                            line=issue["line"],
                            column=issue["column"],
                            end_line=issue.get("endLine"),
                            end_column=issue.get("endColumn"),
                            message=issue["message"],
                            rule_id=f"pylint:{issue['message-id']}",
                        )
                    )

            os.unlink(temp_file)
        except Exception as e:
            logger.warning("pylint_analysis_failed", error=str(e))

        return issues

    async def _analyze_js_ts(
        self, code: str, language: str, filename: Optional[str] = None
    ) -> List[StaticIssue]:
        issues = []
        ext = ".ts" if language == "typescript" else ".js"

        try:
            with tempfile.NamedTemporaryFile(
                mode="w", suffix=ext, delete=False, encoding="utf-8"
            ) as f:
                f.write(code)
                temp_file = f.name

            # ESLint
            result = subprocess.run(
                [
                    "npx",
                    "eslint",
                    "--format=json",
                    "--no-eslintrc",
                    "--parser-options=ecmaVersion:2022,sourceType:module",
                    "--env=es2022,browser,node",
                    "--rule='no-unused-vars:error'",
                    temp_file,
                ],
                capture_output=True,
                text=True,
                timeout=60,
            )

            if result.stdout:
                eslint_results = json.loads(result.stdout)
                for file_result in eslint_results:
                    for issue in file_result.get("messages", []):
                        issues.append(
                            StaticIssue(
                                type=self._map_eslint_type(issue.get("ruleId", "")),
                                severity=self._map_eslint_severity(
                                    issue.get("severity", 1)
                                ),
                                line=issue["line"],
                                column=issue["column"],
                                end_line=issue.get("endLine"),
                                end_column=issue.get("endColumn"),
                                message=issue["message"],
                                rule_id=f"eslint:{issue['ruleId']}",
                            )
                        )

            os.unlink(temp_file)
        except Exception as e:
            logger.warning("eslint_analysis_failed", error=str(e))

        return issues

    def _map_ruff_type(self, code: str) -> IssueType:
        if code.startswith(("E", "F")):
            return IssueType.SYNTAX
        elif code.startswith("W"):
            return IssueType.BEST_PRACTICE
        elif code.startswith(("C", "N")):
            return IssueType.STYLE
        elif code.startswith("S"):
            return IssueType.SECURITY
        elif code.startswith("P"):
            return IssueType.PERFORMANCE
        return IssueType.BEST_PRACTICE

    def _map_ruff_severity(self, code: str) -> IssueSeverity:
        if code.startswith(("E", "F", "S")):
            return IssueSeverity.HIGH
        elif code.startswith("W"):
            return IssueSeverity.MEDIUM
        return IssueSeverity.LOW

    def _map_pylint_type(self, type_str: str) -> IssueType:
        mapping = {
            "error": IssueType.SYNTAX,
            "warning": IssueType.BEST_PRACTICE,
            "refactor": IssueType.BEST_PRACTICE,
            "convention": IssueType.STYLE,
            "info": IssueType.INFO,
        }
        return mapping.get(type_str.lower(), IssueType.BEST_PRACTICE)

    def _map_pylint_severity(self, type_str: str) -> IssueSeverity:
        mapping = {
            "error": IssueSeverity.HIGH,
            "warning": IssueSeverity.MEDIUM,
            "refactor": IssueSeverity.LOW,
            "convention": IssueSeverity.LOW,
            "info": IssueSeverity.INFO,
        }
        return mapping.get(type_str.lower(), IssueSeverity.LOW)

    def _map_eslint_type(self, rule_id: str) -> IssueType:
        if not rule_id:
            return IssueType.BEST_PRACTICE
        if "security" in rule_id.lower() or "xss" in rule_id.lower():
            return IssueType.SECURITY
        if "perf" in rule_id.lower() or "complexity" in rule_id.lower():
            return IssueType.PERFORMANCE
        if "style" in rule_id.lower() or "format" in rule_id.lower():
            return IssueType.STYLE
        return IssueType.BEST_PRACTICE

    def _map_eslint_severity(self, severity: int) -> IssueSeverity:
        # ESLint: 1 = warning, 2 = error
        if severity >= 2:
            return IssueSeverity.HIGH
        return IssueSeverity.MEDIUM

    async def _ai_review(
        self,
        code: str,
        language: str,
        static_issues: List[StaticIssue],
        skill_level: str,
    ) -> Dict[str, Any]:
        static_summary = self._format_static_issues(static_issues)

        system_prompt = self._get_system_prompt(language, skill_level)
        user_prompt = self._get_review_prompt(
            code, language, static_summary, skill_level
        )

        schema = {
            "type": "object",
            "properties": {
                "summary": {"type": "string"},
                "score": {"type": "number", "minimum": 0, "maximum": 100},
                "issues": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "type": {
                                "type": "string",
                                "enum": [t.value for t in IssueType],
                            },
                            "severity": {
                                "type": "string",
                                "enum": [s.value for s in IssueSeverity],
                            },
                            "line_start": {"type": "integer"},
                            "line_end": {"type": "integer"},
                            "title": {"type": "string"},
                            "explanation": {"type": "string"},
                            "suggestion": {"type": "string"},
                            "code_snippet": {"type": "string"},
                            "fixed_code_snippet": {"type": "string"},
                            "benefit": {"type": "string"},
                            "potential_drawback": {"type": "string"},
                        },
                        "required": [
                            "type",
                            "severity",
                            "title",
                            "explanation",
                            "suggestion",
                        ],
                    },
                },
            },
            "required": ["summary", "score", "issues"],
        }

        try:
            result = await self.ai_provider.generate_structured(
                user_prompt, schema, system_prompt
            )
            return result
        except Exception as e:
            logger.error("ai_review_failed", error=str(e))
            return {
                "summary": "AI review failed, showing static analysis only",
                "score": 50,
                "issues": [],
            }

    def _get_system_prompt(self, language: str, skill_level: str) -> str:
        level_descriptions = {
            "beginner": "Beginner programmer learning fundamentals. Explain concepts clearly with examples.",
            "intermediate": "Intermediate programmer familiar with language features. Focus on best practices and patterns.",
            "advanced": "Advanced programmer. Focus on optimization, architecture, and edge cases.",
        }

        return f"""You are an expert {language} code reviewer and programming tutor.
Target audience: {level_descriptions.get(skill_level, level_descriptions["beginner"])}

Review the code for:
1. Syntax errors
2. Logical errors and potential bugs
3. Performance issues
4. Security vulnerabilities
5. Code quality and best practices
6. Readability and maintainability

For each issue, provide:
- Type and severity
- Line numbers (if applicable)
- Clear explanation of WHY it's an issue
- Specific suggestion for fixing
- Code example of the fix
- Benefits and potential drawbacks

Be educational, not just critical. Guide the user to understand and learn."""

    def _get_review_prompt(
        self, code: str, language: str, static_summary: str, skill_level: str
    ) -> str:
        return f"""Language: {language}
Skill level: {skill_level}

Code to review:
```{language}
{code}
```

Static analysis found these issues:
{static_summary}

Please provide a comprehensive review in the specified JSON format."""

    def _format_static_issues(self, issues: List[StaticIssue]) -> str:
        if not issues:
            return "No static analysis issues found."

        lines = []
        for issue in issues[:20]:  # Limit to first 20
            lines.append(
                f"- Line {issue.line}: [{issue.severity.value}] {issue.type.value} - {issue.message} ({issue.rule_id})"
            )
        if len(issues) > 20:
            lines.append(f"... and {len(issues) - 20} more issues")
        return "\n".join(lines)

    async def _analyze_complexity(self, code: str, language: str) -> Dict[str, Any]:
        # AST-based complexity analysis
        if language == "python":
            return self._analyze_python_complexity(code)
        elif language in ("javascript", "typescript"):
            return self._analyze_js_ts_complexity(code)
        return {
            "time_complexity": "Unknown",
            "space_complexity": "Unknown",
            "confidence": "low",
            "details": {},
            "limitations": ["Language not supported for AST analysis"],
        }

    def _analyze_python_complexity(self, code: str) -> Dict[str, Any]:
        try:
            tree = ast.parse(code)
        except SyntaxError:
            return {
                "time_complexity": "Unknown",
                "space_complexity": "Unknown",
                "confidence": "low",
                "details": {},
                "limitations": ["Syntax error prevents analysis"],
            }

        visitor = ComplexityVisitor()
        visitor.visit(tree)

        time_complexity = visitor.get_time_complexity()
        space_complexity = visitor.get_space_complexity()

        return {
            "time_complexity": time_complexity,
            "space_complexity": space_complexity,
            "confidence": "medium" if visitor.has_loops else "high",
            "details": {
                "loops": visitor.loop_count,
                "nested_loops": visitor.max_nesting,
                "recursive_calls": visitor.recursive_calls,
                "function_calls": visitor.function_calls,
                "data_structures": visitor.data_structures,
            },
            "limitations": [
                "AST analysis cannot determine runtime values",
                "Complexity is estimated based on code structure",
                "Library function complexities are assumed",
            ],
        }

    def _analyze_js_ts_complexity(self, code: str) -> Dict[str, Any]:
        # Simple regex-based analysis for JS/TS
        loops = len(re.findall(r"\b(for|while)\s*\(", code))
        recursive = 0

        # Check for recursion (simplified)
        func_names = re.findall(r"function\s+(\w+)\s*\(", code)
        for name in func_names:
            if re.search(rf"\b{name}\s*\(", code):
                recursive += 1

        if loops == 0:
            time_complexity = "O(1)"
        elif loops == 1:
            time_complexity = "O(n)"
        elif loops == 2:
            time_complexity = "O(n²)"
        else:
            time_complexity = "O(n^k)"

        return {
            "time_complexity": time_complexity,
            "space_complexity": "O(1)" if recursive == 0 else "O(n)",
            "confidence": "low",
            "details": {
                "loops": loops,
                "recursive_functions": recursive,
            },
            "limitations": [
                "Regex-based analysis is approximate",
                "Cannot analyze dynamic code",
                "Library complexities not accounted for",
            ],
        }

    def _combine_results(
        self,
        static_issues: List[StaticIssue],
        ai_result: Dict[str, Any],
        complexity: Dict[str, Any],
        code: str,
        language: str,
    ) -> Dict[str, Any]:
        # Convert static issues to AI format
        all_issues = []

        for issue in static_issues:
            all_issues.append(
                {
                    "type": issue.type.value,
                    "severity": issue.severity.value,
                    "line_start": issue.line,
                    "line_end": issue.end_line,
                    "column_start": issue.column,
                    "column_end": issue.end_column,
                    "title": (
                        issue.message.split(":")[0]
                        if ":" in issue.message
                        else issue.message[:50]
                    ),
                    "explanation": issue.message,
                    "suggestion": f"Fix the {issue.type.value} issue: {issue.message}",
                    "code_snippet": self._get_code_snippet(code, issue.line),
                    "fixed_code_snippet": None,
                    "benefit": "Fixes static analysis issue",
                    "potential_drawback": None,
                    "rule_id": issue.rule_id,
                    "source": "static",
                }
            )

        # Add AI issues
        for issue in ai_result.get("issues", []):
            issue["source"] = "ai"
            all_issues.append(issue)

        # Sort by severity and line
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
        all_issues.sort(
            key=lambda x: (severity_order.get(x["severity"], 5), x.get("line_start", 0))
        )

        return {
            "status": "completed",
            "summary": ai_result.get("summary", "Code review completed"),
            "score": ai_result.get("score", 70),
            "issues": all_issues,
            "complexity": complexity,
        }

    def _get_code_snippet(self, code: str, line: int, context: int = 2) -> str:
        lines = code.split("\n")
        start = max(0, line - 1 - context)
        end = min(len(lines), line + context)
        snippet_lines = []
        for i in range(start, end):
            marker = ">>>" if i == line - 1 else "   "
            snippet_lines.append(f"{marker} {i+1:4d}: {lines[i]}")
        return "\n".join(snippet_lines)


class ComplexityVisitor(ast.NodeVisitor):
    def __init__(self):
        self.loop_count = 0
        self.max_nesting = 0
        self.current_nesting = 0
        self.recursive_calls = 0
        self.function_calls = 0
        self.data_structures = []
        self.function_names = set()
        self.has_loops = False

    def visit_FunctionDef(self, node):
        self.function_names.add(node.name)
        self.generic_visit(node)

    def visit_AsyncFunctionDef(self, node):
        self.function_names.add(node.name)
        self.generic_visit(node)

    def visit_For(self, node):
        self.loop_count += 1
        self.has_loops = True
        self.current_nesting += 1
        self.max_nesting = max(self.max_nesting, self.current_nesting)
        self.generic_visit(node)
        self.current_nesting -= 1

    def visit_While(self, node):
        self.loop_count += 1
        self.has_loops = True
        self.current_nesting += 1
        self.max_nesting = max(self.max_nesting, self.current_nesting)
        self.generic_visit(node)
        self.current_nesting -= 1

    def visit_ListComp(self, node):
        self.loop_count += 1
        self.has_loops = True
        self.generic_visit(node)

    def visit_SetComp(self, node):
        self.loop_count += 1
        self.has_loops = True
        self.generic_visit(node)

    def visit_DictComp(self, node):
        self.loop_count += 1
        self.has_loops = True
        self.generic_visit(node)

    def visit_Call(self, node):
        self.function_calls += 1
        if isinstance(node.func, ast.Name):
            if node.func.id in self.function_names:
                self.recursive_calls += 1
        self.generic_visit(node)

    def visit_List(self, node):
        self.generic_visit(node)

    def visit_Dict(self, node):
        self.generic_visit(node)

    def visit_Set(self, node):
        self.generic_visit(node)

    def get_time_complexity(self) -> str:
        if self.loop_count == 0:
            return "O(1)"
        elif self.loop_count == 1:
            return "O(n)"
        elif self.max_nesting >= 2:
            return f"O(n^{self.max_nesting})"
        else:
            return "O(n²)"

    def get_space_complexity(self) -> str:
        if self.recursive_calls > 0:
            return "O(n)"  # Call stack
        return "O(1)"
