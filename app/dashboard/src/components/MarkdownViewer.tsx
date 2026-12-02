import {
  Badge,
  Box,
  Code,
  Divider,
  Heading,
  HStack,
  IconButton,
  Link,
  ListItem,
  OrderedList,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
  UnorderedList,
  useClipboard,
  useColorMode,
  VStack,
} from "@chakra-ui/react";
import { CheckIcon, ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import { FC, ReactNode, useMemo } from "react";

type MarkdownViewerProps = {
  content: string;
};

const CodeBlockWithCopy: FC<{ language: string; code: string; isDark: boolean; borderColor: string; codeBg: string }> = ({
  language,
  code,
  isDark,
  borderColor,
  codeBg,
}) => {
  const { hasCopied, onCopy } = useClipboard(code);

  return (
    <Box
      my={3}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      bg={codeBg}
      position="relative"
      overflow="hidden"
    >
      <HStack
        justifyContent="space-between"
        px={3.5}
        py={1.5}
        borderBottom="1px solid"
        borderColor={borderColor}
        bg={isDark ? "gray.800" : "gray.100"}
      >
        <Text
          fontSize="11px"
          fontWeight="bold"
          textTransform="uppercase"
          color="gray.400"
          letterSpacing="wider"
        >
          {language || "code"}
        </Text>
        <Tooltip label={hasCopied ? "Copied!" : "Copy code"} closeOnClick={false}>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Copy code"
            icon={hasCopied ? <CheckIcon width="14" color="#48BB78" /> : <ClipboardDocumentIcon width="14" />}
            onClick={onCopy}
          />
        </Tooltip>
      </HStack>
      <Box p={3.5} overflowX="auto">
        <pre
          style={{
            margin: 0,
            fontFamily: 'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
            fontSize: "12.5px",
            lineHeight: "1.6",
          }}
        >
          {code}
        </pre>
      </Box>
    </Box>
  );
};

export const MarkdownViewer: FC<MarkdownViewerProps> = ({ content }) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "gray.200";
  const codeBg = isDark ? "gray.850" : "gray.50";

  const renderInline = (text: string): ReactNode[] => {
    // Split by inline code: `code`
    const parts = text.split(/(`[^`]+`)/g);
    return parts.map((part, index) => {
      if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
        return (
          <Code
            key={index}
            fontSize="xs"
            px={1.5}
            py={0.5}
            borderRadius="md"
            colorScheme="blue"
            bg={isDark ? "blue.900" : "blue.50"}
            color={isDark ? "blue.200" : "blue.700"}
          >
            {part.slice(1, -1)}
          </Code>
        );
      }

      // Handle bold **text**
      const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={index}>
          {boldParts.map((bPart, bIdx) => {
            if (bPart.startsWith("**") && bPart.endsWith("**") && bPart.length >= 4) {
              return (
                <strong key={bIdx} style={{ fontWeight: 600 }}>
                  {bPart.slice(2, -2)}
                </strong>
              );
            }

            // Handle italic *text*
            const italicParts = bPart.split(/(\*[^*]+\*)/g);
            return (
              <span key={bIdx}>
                {italicParts.map((iPart, iIdx) => {
                  if (iPart.startsWith("*") && iPart.endsWith("*") && iPart.length >= 2) {
                    return <em key={iIdx}>{iPart.slice(1, -1)}</em>;
                  }

                  // Handle links: [label](url)
                  const linkParts = iPart.split(/(\[[^\]]+\]\([^)]+\))/g);
                  return (
                    <span key={iIdx}>
                      {linkParts.map((lPart, lIdx) => {
                        const linkMatch = lPart.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
                        if (linkMatch) {
                          return (
                            <Link
                              key={lIdx}
                              href={linkMatch[2]}
                              isExternal
                              color="primary.500"
                              textDecoration="underline"
                            >
                              {linkMatch[1]}
                            </Link>
                          );
                        }
                        return lPart;
                      })}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </span>
      );
    });
  };

  const elements = useMemo(() => {
    if (!content) return [];

    const lines = content.split("\n");
    const result: ReactNode[] = [];
    let inCodeBlock = false;
    let codeLanguage = "";
    let codeLines: string[] = [];
    let listItems: string[] = [];
    let listIsOrdered = false;
    let tableLines: string[] = [];

    const flushList = () => {
      if (listItems.length === 0) return;
      if (listIsOrdered) {
        result.push(
          <OrderedList key={`ol-${result.length}`} spacing={1.5} pl={4} my={2.5}>
            {listItems.map((item, idx) => (
              <ListItem key={idx} fontSize="13.5px" color={isDark ? "gray.300" : "gray.700"}>
                {renderInline(item)}
              </ListItem>
            ))}
          </OrderedList>
        );
      } else {
        result.push(
          <UnorderedList key={`ul-${result.length}`} spacing={1.5} pl={4} my={2.5}>
            {listItems.map((item, idx) => (
              <ListItem key={idx} fontSize="13.5px" color={isDark ? "gray.300" : "gray.700"}>
                {renderInline(item)}
              </ListItem>
            ))}
          </UnorderedList>
        );
      }
      listItems = [];
    };

    const flushCodeBlock = () => {
      if (codeLines.length === 0) return;
      result.push(
        <CodeBlockWithCopy
          key={`code-${result.length}`}
          language={codeLanguage}
          code={codeLines.join("\n")}
          isDark={isDark}
          borderColor={borderColor}
          codeBg={codeBg}
        />
      );
      codeLines = [];
    };

    const flushTable = () => {
      if (tableLines.length === 0) return;
      // Parse markdown table: header row, delimiter row, data rows
      const parseRow = (line: string) =>
        line
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headerCols = parseRow(tableLines[0]);
      const dataRows = tableLines.slice(2).map(parseRow);

      result.push(
        <Box
          key={`table-${result.length}`}
          my={3.5}
          borderRadius="lg"
          border="1px solid"
          borderColor={borderColor}
          overflowX="auto"
        >
          <Table size="sm" variant="simple">
            <Thead bg={isDark ? "gray.750" : "gray.50"}>
              <Tr>
                {headerCols.map((col, idx) => (
                  <Th key={idx} color={isDark ? "gray.300" : "gray.700"} py={2.5}>
                    {renderInline(col)}
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody>
              {dataRows.map((row, rIdx) => (
                <Tr
                  key={rIdx}
                  _hover={{ bg: isDark ? "gray.750" : "gray.50" }}
                  borderTop="1px solid"
                  borderColor={borderColor}
                >
                  {row.map((cell, cIdx) => (
                    <Td key={cIdx} fontSize="13px" py={2.5} color={isDark ? "gray.300" : "gray.700"}>
                      {renderInline(cell)}
                    </Td>
                  ))}
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      );
      tableLines = [];
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code blocks ```
      if (line.trim().startsWith("```")) {
        if (inCodeBlock) {
          flushCodeBlock();
          inCodeBlock = false;
        } else {
          flushList();
          flushTable();
          inCodeBlock = true;
          codeLanguage = line.trim().slice(3).trim();
        }
        continue;
      }

      if (inCodeBlock) {
        codeLines.push(line);
        continue;
      }

      // Check Table rows (| ... |)
      if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
        flushList();
        tableLines.push(line);
        continue;
      } else if (tableLines.length > 0) {
        flushTable();
      }

      // Check unordered list
      const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
      if (ulMatch) {
        if (listItems.length > 0 && listIsOrdered) flushList();
        listIsOrdered = false;
        listItems.push(ulMatch[2]);
        continue;
      }

      // Check ordered list
      const olMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
      if (olMatch) {
        if (listItems.length > 0 && !listIsOrdered) flushList();
        listIsOrdered = true;
        listItems.push(olMatch[2]);
        continue;
      }

      // If we encounter a non-list line, flush list
      flushList();

      const trimmed = line.trim();
      if (!trimmed) {
        continue;
      }

      // Horizontal rule
      if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
        result.push(<Divider key={`hr-${i}`} my={5} borderColor={borderColor} />);
        continue;
      }

      // Headings
      if (trimmed.startsWith("# ")) {
        result.push(
          <Box key={`h1-${i}`} mt={5} mb={2.5} pb={1.5} borderBottom="1px solid" borderColor={borderColor}>
            <Heading as="h1" fontSize="20px" fontWeight="bold" color={isDark ? "white" : "gray.900"}>
              {renderInline(trimmed.slice(2))}
            </Heading>
          </Box>
        );
        continue;
      }
      if (trimmed.startsWith("## ")) {
        result.push(
          <Box key={`h2-${i}`} mt={4} mb={2} pb={1} borderBottom="1px solid" borderColor={borderColor}>
            <Heading as="h2" fontSize="16px" fontWeight="bold" color={isDark ? "gray.100" : "gray.800"}>
              {renderInline(trimmed.slice(3))}
            </Heading>
          </Box>
        );
        continue;
      }
      if (trimmed.startsWith("### ")) {
        result.push(
          <Heading key={`h3-${i}`} as="h3" fontSize="14px" fontWeight="semibold" mt={3} mb={1.5} color={isDark ? "gray.200" : "gray.700"}>
            {renderInline(trimmed.slice(4))}
          </Heading>
        );
        continue;
      }

      // Blockquotes and Alerts
      if (trimmed.startsWith("> ")) {
        const quoteText = trimmed.slice(2).trim();
        let alertScheme = "blue";
        let alertLabel = "NOTE";
        let bodyText = quoteText;

        if (quoteText.startsWith("[!NOTE]")) {
          alertScheme = "blue";
          alertLabel = "NOTE";
          bodyText = quoteText.slice(7).trim();
        } else if (quoteText.startsWith("[!TIP]")) {
          alertScheme = "green";
          alertLabel = "TIP";
          bodyText = quoteText.slice(6).trim();
        } else if (quoteText.startsWith("[!IMPORTANT]")) {
          alertScheme = "purple";
          alertLabel = "IMPORTANT";
          bodyText = quoteText.slice(12).trim();
        } else if (quoteText.startsWith("[!WARNING]")) {
          alertScheme = "orange";
          alertLabel = "WARNING";
          bodyText = quoteText.slice(10).trim();
        }

        result.push(
          <Box
            key={`quote-${i}`}
            pl={3.5}
            pr={3}
            py={2}
            my={2.5}
            borderLeft="3.5px solid"
            borderColor={`${alertScheme}.500`}
            bg={isDark ? "gray.750" : "gray.50"}
            borderRadius="md"
          >
            {quoteText.startsWith("[!") && (
              <Badge colorScheme={alertScheme} fontSize="10px" mb={1} px={1.5} borderRadius="sm">
                {alertLabel}
              </Badge>
            )}
            <Text fontSize="13px" fontStyle={quoteText.startsWith("[!") ? "normal" : "italic"} color={isDark ? "gray.300" : "gray.600"}>
              {renderInline(bodyText)}
            </Text>
          </Box>
        );
        continue;
      }

      // Regular paragraph
      result.push(
        <Text
          key={`p-${i}`}
          fontSize="13.5px"
          lineHeight="1.7"
          color={isDark ? "gray.300" : "gray.700"}
          my={1.5}
        >
          {renderInline(trimmed)}
        </Text>
      );
    }

    flushList();
    flushTable();
    if (inCodeBlock) flushCodeBlock();

    return result;
  }, [content, isDark, borderColor, codeBg]);

  return (
    <VStack align="stretch" spacing={1} w="full">
      {elements}
    </VStack>
  );
};
